from typing import Dict, Optional, Tuple

import httpx

PVGIS_URL = "https://re.jrc.ec.europa.eu/api/v5_3/PVcalc"
PVGIS_TIMEOUT_SECONDS = 4.0

_IRRADIANCE_CACHE: Dict[Tuple[float, float], float] = {}


def clear_irradiance_cache() -> None:
    """Clear cached PVGIS irradiance lookups (useful in tests)."""
    _IRRADIANCE_CACHE.clear()


def get_annual_yield_per_kw(
    lat: Optional[float],
    lng: Optional[float],
    default_yield: float = 1500.0,
    use_live: bool = False,
) -> Tuple[float, str]:
    """Fetch annual kWh/kWp from PVGIS 5.3 with in-memory caching and Jaipur fallback."""
    if not use_live or lat is None or lng is None:
        return float(default_yield), "jaipur_default"

    if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
        return float(default_yield), "jaipur_default"

    cache_key = (round(lat, 2), round(lng, 2))
    if cache_key in _IRRADIANCE_CACHE:
        return _IRRADIANCE_CACHE[cache_key], "pvgis_5_3"

    try:
        response = httpx.get(
            PVGIS_URL,
            params={
                "lat": lat,
                "lon": lng,
                "peakpower": 1,
                "loss": 14,
                "outputformat": "json",
            },
            timeout=PVGIS_TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        payload = response.json()
        annual_yield = float(payload["outputs"]["totals"]["fixed"]["E_y"])
        if annual_yield <= 0:
            return float(default_yield), "jaipur_default"

        rounded_yield = round(annual_yield, 1)
        _IRRADIANCE_CACHE[cache_key] = rounded_yield
        return rounded_yield, "pvgis_5_3"
    except Exception:
        return float(default_yield), "jaipur_default"
