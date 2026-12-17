import base64
import binascii
import logging
import os
import re
import sys
from typing import Any, Dict, List, Literal, Optional, Tuple

from google import genai
from pydantic import BaseModel

logger = logging.getLogger("solar_roi.vision")
if not logger.handlers and not logging.getLogger().handlers:
    _handler = logging.StreamHandler(sys.stderr)
    _handler.setFormatter(
        logging.Formatter("%(asctime)s %(levelname)s [%(name)s] %(message)s")
    )
    logger.addHandler(_handler)
logger.setLevel(logging.INFO)


def _flush_vision_logs() -> None:
    for handler in logger.handlers:
        handler.flush()
    sys.stderr.flush()

MODEL_NAME = "gemini-3.5-flash-lite"
FALLBACK_MODEL_NAME = "gemini-4-hydrogen"
INTERACTIONS_API_VERSION = "v1beta"
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB decoded cap
ALLOWED_IMAGE_MIMES = {"image/jpeg", "image/png", "image/webp"}

_KEY_PATTERN = re.compile(r"AIza[0-9A-Za-z_-]{10,}")
_KEY_PARAM_PATTERN = re.compile(
    r"(?i)(api[_-]?key|x-goog-api-key|key)\s*[:=]\s*\S+"
)
_DATA_URL_PATTERN = re.compile(
    r"data:image/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]+"
)


class RoofAnalysisSchema(BaseModel):
    """Structured schema for Gemini vision output (bounds clamped in Python)."""

    usable_percent: float
    obstacles: List[str]
    shadow_risk: Literal["Low", "Medium", "High"]


def get_gemini_api_key() -> Optional[str]:
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if not key or key == "your_key_here":
        return None
    return key


def is_vision_ready() -> bool:
    return bool(get_gemini_api_key())


def sanitize_error_message(raw_message: Any, api_key: Optional[str] = None) -> str:
    """Strip API keys, auth headers, and base64 image payloads from error messages."""
    text = str(raw_message or "").strip()
    if api_key:
        text = text.replace(api_key, "[REDACTED]")
    text = _KEY_PATTERN.sub("[REDACTED_KEY]", text)
    text = _KEY_PARAM_PATTERN.sub(r"\1=[REDACTED]", text)
    text = _DATA_URL_PATTERN.sub("[REDACTED_IMAGE]", text)
    text = " ".join(text.split())
    if len(text) > 200:
        return text[:197] + "..."
    return text or "unknown_error"


def fallback_roof_response(
    source: str, error_reason: Optional[str] = None
) -> Dict[str, Any]:
    return {
        "usable_percent": 78,
        "obstacles": ["Parapet Wall", "Water Tank"],
        "shadow_risk": "Low",
        "source": source,
        "error_reason": error_reason,
    }


def log_and_fallback(
    *,
    stage: str,
    model: str,
    source: str,
    exc: Optional[Exception] = None,
    reason: Optional[str] = None,
    api_key: Optional[str] = None,
) -> Dict[str, Any]:
    """Emit structured warning log (without secrets/base64) and build fallback payload."""
    exc_class = type(exc).__name__ if exc is not None else "ValidationFallback"
    raw_msg = str(exc) if exc is not None else (reason or "unspecified_fallback")
    sanitized = sanitize_error_message(raw_msg, api_key=api_key)
    error_reason = f"{exc_class}: {sanitized}" if exc is not None else sanitized

    logger.warning(
        "Roof vision fallback triggered | stage=%s | model=%s | exc=%s | reason=%s",
        stage,
        model,
        exc_class,
        sanitized,
    )
    _flush_vision_logs()
    return fallback_roof_response(source=source, error_reason=error_reason)


def detect_image_mime(
    raw_bytes: bytes, declared_mime: Optional[str] = None
) -> Optional[str]:
    """Validate and return an allowed image MIME type from magic bytes or declared MIME."""
    if raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        detected = "image/png"
    elif raw_bytes.startswith(b"\xff\xd8\xff"):
        detected = "image/jpeg"
    elif raw_bytes[:4] == b"RIFF" and raw_bytes[8:12] == b"WEBP":
        detected = "image/webp"
    else:
        detected = None

    if detected:
        if declared_mime and declared_mime.lower() not in ALLOWED_IMAGE_MIMES:
            return None
        return detected

    if declared_mime and declared_mime.lower() in ALLOWED_IMAGE_MIMES:
        return declared_mime.lower()
    return None


def decode_base64_image(image_base64: str) -> Optional[Tuple[bytes, str]]:
    """Decode raw base64 or data URL into (bytes, mime_type), rejecting invalid/oversized payloads."""
    payload = image_base64.strip()
    if not payload:
        return None

    declared_mime: Optional[str] = None
    if payload.startswith("data:"):
        header, sep, b64_part = payload.partition(",")
        if not sep or ";base64" not in header.lower():
            return None
        mime_candidate = header[5:].split(";", 1)[0].strip().lower()
        if mime_candidate not in ALLOWED_IMAGE_MIMES:
            return None
        declared_mime = mime_candidate
        payload = b64_part.strip()

    compact = "".join(payload.split())
    if not compact:
        return None

    try:
        decoded = base64.b64decode(compact, validate=True)
    except (binascii.Error, ValueError):
        return None

    if not decoded or len(decoded) > MAX_IMAGE_BYTES:
        return None

    mime_type = detect_image_mime(decoded, declared_mime)
    if not mime_type:
        return None

    return decoded, mime_type


def _extract_interaction_text(interaction: Any) -> Optional[str]:
    text = getattr(interaction, "output_text", None)
    if isinstance(text, str) and text.strip():
        return text

    outputs = getattr(interaction, "outputs", None) or []
    for item in outputs:
        candidate = getattr(item, "text", None)
        if isinstance(candidate, str) and candidate.strip():
            return candidate
    return None


class EmptyInteractionOutputError(ValueError):
    """Raised when Gemini returns an interaction without output_text."""


def _is_retryable_model_error(exc: Exception) -> bool:
    if isinstance(exc, EmptyInteractionOutputError):
        return True
    code = getattr(exc, "code", None) or getattr(exc, "status_code", None)
    if code in {404, 503}:
        return True
    combined = f"{type(exc).__name__} {exc}".lower()
    return any(
        token in combined
        for token in (
            "404",
            "notfound",
            "not_found",
            "503",
            "serviceunavailable",
            "service_unavailable",
            "unavailable",
            "overload",
        )
    )


def _call_and_parse_interaction(
    client: Any,
    model_name: str,
    prompt: str,
    b64_image: str,
    mime_type: str,
) -> Dict[str, Any]:
    interaction = client.interactions.create(
        model=model_name,
        api_version=INTERACTIONS_API_VERSION,
        store=False,
        input=[
            {"type": "text", "text": prompt},
            {"type": "image", "data": b64_image, "mime_type": mime_type},
        ],
        response_format={
            "type": "text",
            "mime_type": "application/json",
            "schema": RoofAnalysisSchema.model_json_schema(),
        },
    )
    raw_text = _extract_interaction_text(interaction)
    if not raw_text:
        status = getattr(interaction, "status", "unknown")
        raise EmptyInteractionOutputError(
            f"Empty interaction.output_text from {model_name} (status={status})"
        )

    parsed = RoofAnalysisSchema.model_validate_json(raw_text)
    clamped_percent = round(max(10.0, min(100.0, float(parsed.usable_percent))), 1)
    obstacles = [item.strip() for item in parsed.obstacles if item.strip()]

    return {
        "usable_percent": clamped_percent,
        "obstacles": obstacles,
        "shadow_risk": parsed.shadow_risk,
        "source": "gemini_vision",
        "model_used": model_name,
    }


def analyze_roof_image_bytes(
    image_bytes: bytes,
    mime_type: Optional[str],
    lat: Optional[float] = None,
    lng: Optional[float] = None,
) -> Dict[str, Any]:
    """Analyze validated rooftop image bytes via Gemini Interactions API with retry & fallback."""
    if not image_bytes:
        return log_and_fallback(
            stage="validate_image",
            model="none",
            source="mock_fallback",
            reason="empty_image_bytes",
        )

    if len(image_bytes) > MAX_IMAGE_BYTES:
        return log_and_fallback(
            stage="validate_image",
            model="none",
            source="mock_fallback",
            reason="image_exceeds_5mb",
        )

    resolved_mime = detect_image_mime(image_bytes, mime_type)
    if not resolved_mime:
        return log_and_fallback(
            stage="validate_mime",
            model="none",
            source="mock_fallback",
            reason="unsupported_or_invalid_mime",
        )

    api_key = get_gemini_api_key()
    if not api_key:
        return log_and_fallback(
            stage="check_api_key",
            model=MODEL_NAME,
            source="mock_fallback",
            reason="missing_gemini_api_key",
        )

    b64_image = base64.b64encode(image_bytes).decode("ascii")
    location_hint = (
        f" Coordinates: lat={lat}, lng={lng}."
        if lat is not None and lng is not None
        else ""
    )
    prompt = (
        "Analyze this rooftop image for solar panel installation in Jaipur, India."
        f"{location_hint} Estimate the usable roof percentage (10 to 100), list visible "
        "obstacles (e.g., Water Tank, Parapet Wall, HVAC Unit, Tree Shade, Staircase Room), "
        "and classify overall shadow_risk as Low, Medium, or High."
    )

    try:
        client = genai.Client(api_key=api_key)
    except Exception as exc:
        return log_and_fallback(
            stage="init_client",
            model=MODEL_NAME,
            source="safety_fallback",
            exc=exc,
            api_key=api_key,
        )

    try:
        return _call_and_parse_interaction(
            client, MODEL_NAME, prompt, b64_image, resolved_mime
        )
    except Exception as primary_exc:
        if not _is_retryable_model_error(primary_exc):
            return log_and_fallback(
                stage="gemini_primary",
                model=MODEL_NAME,
                source="safety_fallback",
                exc=primary_exc,
                api_key=api_key,
            )

        logger.warning(
            "Primary Gemini vision call failed; retrying fallback model | stage=%s | model=%s | next_model=%s | exc=%s | reason=%s",
            "gemini_primary_retry",
            MODEL_NAME,
            FALLBACK_MODEL_NAME,
            type(primary_exc).__name__,
            sanitize_error_message(primary_exc, api_key=api_key),
        )
        _flush_vision_logs()

        try:
            return _call_and_parse_interaction(
                client, FALLBACK_MODEL_NAME, prompt, b64_image, resolved_mime
            )
        except Exception as retry_exc:
            return log_and_fallback(
                stage="gemini_fallback_model",
                model=FALLBACK_MODEL_NAME,
                source="safety_fallback",
                exc=retry_exc,
                api_key=api_key,
            )


def analyze_roof_base64(
    image_base64: Optional[str],
    lat: Optional[float] = None,
    lng: Optional[float] = None,
) -> Dict[str, Any]:
    """Decode base64/data-URL image and run rooftop vision analysis with safe fallback."""
    if not image_base64:
        return log_and_fallback(
            stage="decode_base64",
            model="none",
            source="mock_fallback",
            reason="missing_image_base64",
        )

    decoded = decode_base64_image(image_base64)
    if decoded is None:
        return log_and_fallback(
            stage="decode_base64",
            model="none",
            source="mock_fallback",
            reason="invalid_base64_or_image_exceeds_5mb",
        )

    image_bytes, mime_type = decoded
    return analyze_roof_image_bytes(
        image_bytes=image_bytes,
        mime_type=mime_type,
        lat=lat,
        lng=lng,
    )
