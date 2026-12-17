/**
 * Google AI Studio (Gemini) Rooftop Vision & Solar Assessment Service.
 * Uses VITE_GEMINI_API_KEY (or a session key configured in Settings).
 * Note: Google AI Studio keys power Gemini multimodal/AI analysis, not Google Maps Platform tiles.
 */

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite-preview', 'gemini-flash-latest'];

export function getConfiguredGeminiKey(overrideKey) {
  const candidate = (overrideKey ?? import.meta.env.VITE_GEMINI_API_KEY ?? '').trim();
  return candidate || null;
}

export function maskApiKey(key) {
  if (!key) return 'Not configured';
  if (key.length <= 10) return '••••••••';
  return `${key.slice(0, 6)}••••••${key.slice(-4)}`;
}

/**
 * Verifies a Google AI Studio key against the Gemini /models endpoint.
 */
export async function testGeminiConnection(apiKeyOverride) {
  const key = getConfiguredGeminiKey(apiKeyOverride);
  if (!key) {
    return { ok: false, message: 'No Google AI Studio API key configured.' };
  }

  const res = await fetch(`${GEMINI_BASE_URL}/models`, {
    headers: { 'x-goog-api-key': key },
  });

  if (!res.ok) {
    return {
      ok: false,
      message: `Gemini API rejected key (HTTP ${res.status}).`,
    };
  }

  const data = await res.json();
  const count = Array.isArray(data?.models) ? data.models.length : 0;
  return {
    ok: true,
    message: `Google AI Studio key verified (${count} Gemini models available).`,
  };
}

/**
 * Runs rooftop solar potential & obstacle analysis using Gemini.
 * Accepts optional base64 image data (from uploaded rooftop/satellite screenshot)
 * plus building coordinates and dimensions.
 */
export async function analyzeRooftopWithGemini({
  building,
  imageBase64 = null,
  mimeType = null,
  apiKeyOverride = null,
}) {
  const key = getConfiguredGeminiKey(apiKeyOverride);
  if (!key) {
    throw new Error('Google AI Studio API key is not configured.');
  }

  const prompt = [
    `Analyze rooftop solar potential for "${building.name}" located at ${building.address}, ${building.city}`,
    `(lat: ${building.coordinates.lat}, lng: ${building.coordinates.lng}).`,
    `Structural footprint: ${building.roof.dimensions.widthM}m x ${building.roof.dimensions.depthM}m (${building.roof.totalAreaSqm} sqm).`,
    imageBase64
      ? 'Inspect the attached rooftop/aerial image to identify visible obstructions, roof geometry, and shading risk.'
      : 'Provide an engineering estimate of usable roof percentage (10-95), likely rooftop obstacles (e.g. HVAC Unit, Parapet Wall, Water Tank, Skylight, Tree Shade), shadow_risk (Low, Medium, or High), recommended_tilt_deg (0-35), and a concise 1-sentence technical summary.',
    'Return strict JSON with keys: usable_percent (number), obstacles (string[]), shadow_risk ("Low"|"Medium"|"High"), recommended_tilt_deg (number), summary (string).',
  ].join(' ');

  const parts = [{ text: prompt }];
  if (imageBase64 && mimeType) {
    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: imageBase64,
      },
    });
  }

  const payload = {
    contents: [{ parts }],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
    },
  };

  let lastError = null;
  for (const model of GEMINI_MODELS) {
    try {
      const response = await fetch(
        `${GEMINI_BASE_URL}/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': key,
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        lastError = errBody?.error?.message || `HTTP ${response.status}`;
        continue;
      }

      const json = await response.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        lastError = 'Empty response from Gemini model.';
        continue;
      }

      const parsed = JSON.parse(rawText);
      const usablePercent = Math.round(
        Math.max(10, Math.min(95, Number(parsed.usable_percent) || building.roof.utilizationPct))
      );
      const obstacles = Array.isArray(parsed.obstacles)
        ? parsed.obstacles.map((o) => String(o).trim()).filter(Boolean).slice(0, 6)
        : building.roof.obstacles.map((o) => o.label);
      const shadowRisk = ['Low', 'Medium', 'High'].includes(parsed.shadow_risk)
        ? parsed.shadow_risk
        : 'Low';
      const recommendedTilt = Math.round(
        Math.max(0, Math.min(35, Number(parsed.recommended_tilt_deg) || building.roof.tiltDeg))
      );

      return {
        usable_percent: usablePercent,
        obstacles,
        shadow_risk: shadowRisk,
        recommended_tilt_deg: recommendedTilt,
        summary:
          typeof parsed.summary === 'string' && parsed.summary.trim()
            ? parsed.summary.trim()
            : 'Gemini rooftop solar feasibility assessment completed.',
        model,
        source: imageBase64 ? 'gemini_vision_upload' : 'gemini_ai',
      };
    } catch (err) {
      lastError = err?.message || 'Gemini request failed.';
    }
  }

  throw new Error(lastError || 'Gemini models are temporarily unavailable.');
}
