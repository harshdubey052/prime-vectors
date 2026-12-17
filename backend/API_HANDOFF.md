# Solar ROI API — Teammate & Deployment Handoff

## Base URLs & CORS
- **Local Development:** `http://127.0.0.1:8000`
- **Interactive Swagger Docs:** `http://127.0.0.1:8000/docs`
- **CORS:** `CORSMiddleware` is configured with `allow_origins=["*"]`, `allow_credentials=False`, `allow_methods=["*"]`, `allow_headers=["*"]` so any React/Vite frontend origin can call the API cleanly without wildcard-credential CORS errors.

---

## Endpoints

### 1. Health Check — `GET /`
Fast, zero-external-call readiness check returning model and config status.

**Sample Response (`200 OK`):**
```json
{
  "status": "ok",
  "service": "Solar ROI Backend Live",
  "vision_ready": true,
  "model": "gemini-3.5-flash-lite",
  "locations_count": 3
}
```

---

### 2. Demo Locations & Tariffs — `GET /api/demo-locations`
Reads directly from `backend/data/jaipur_data.json`.

**Sample Response (`200 OK`):**
```json
{
  "tariff_rates_inr": {
    "residential": 8.0,
    "industrial": 9.5
  },
  "locations": [
    {
      "id": "home-vdn",
      "name": "Vidyadhar Nagar Home",
      "building_type": "residential",
      "lat": 26.9612,
      "lng": 75.7788,
      "area_sqm": 120,
      "monthly_bill_inr": 4500
    },
    {
      "id": "campus-kukas",
      "name": "Arya College Campus (Kukas)",
      "building_type": "industrial",
      "lat": 27.0289,
      "lng": 75.8938,
      "area_sqm": 850,
      "monthly_bill_inr": 150000
    },
    {
      "id": "factory-sitapura",
      "name": "Sitapura Industrial Unit",
      "building_type": "industrial",
      "lat": 26.7824,
      "lng": 75.8266,
      "area_sqm": 600,
      "monthly_bill_inr": 95000
    }
  ]
}
```

---

### 3. Calculate Solar ROI — `POST /api/calculate-roi`
Supports PM Surya Ghar residential subsidies, 5-year 40% WDV Accelerated Depreciation for industrial/commercial sites (Section 33, Income-tax Act 2025), and optional live PVGIS 5.3 irradiance lookup.

**Sample Request (all optional fields shown with defaults):**
```json
{
  "area_sqm": 120,
  "usable_percent": 78,
  "building_type": "residential",
  "monthly_bill_inr": 4500,
  "lat": 26.9612,
  "lng": 75.7788,
  "tax_rate": 0.25,
  "put_to_use_180_days": true,
  "use_live_irradiance": false,
  "size_to_bill": true
}
```

**Sample Response (`200 OK`):**
```json
{
  "panel_count": 8,
  "capacity_kw": 4.4,
  "annual_kwh": 6600.0,
  "annual_yield_per_kw": 1500.0,
  "yield_source": "jaipur_default",
  "installation_cost": 242000,
  "subsidy_inr": 78000,
  "tax_benefit_inr": 0,
  "ad_tax_savings_5yr_inr": 0,
  "net_cost": 164000,
  "payback_years": 3.0,
  "co2_saved_tons": 135.3,
  "yearly_cashflow": [
    {
      "year": 1,
      "savings_inr": 52800,
      "tax_saving_inr": 0,
      "cumulative_cashflow_inr": -111200
    }
  ]
}
```
*(Note: `size_to_bill: true` caps capacity to estimated annual bill demand with a minimum of 1 panel; pass `size_to_bill: false` for pure max-roof capacity. `yearly_cashflow` contains 25 entries for years `1` through `25`; `yield_source` is `"pvgis_5_3"` when `use_live_irradiance` is `true` and PVGIS succeeds, or `"jaipur_default"` otherwise.)*

---

### 4. Analyze Roof (Base64 JSON) — `POST /api/analyze-roof`
Accepts raw base64 or a `data:image/...;base64,...` data URL (`image/jpeg`, `image/png`, `image/webp`; max 5 MB decoded). Uses Gemini `gemini-3.5-flash-lite` via `google-genai` Interactions API (`store=False`).

**Sample Request:**
```json
{
  "image_base64": "data:image/png;base64,iVBORw0KGgo...",
  "lat": 26.9612,
  "lng": 75.7788
}
```

**Sample Response (`200 OK`):**
```json
{
  "usable_percent": 78,
  "obstacles": ["Parapet Wall", "Water Tank"],
  "shadow_risk": "Low",
  "source": "gemini_vision",
  "model_used": "gemini-3.5-flash-lite"
}
```
*(Fallback `source` values: `"mock_fallback"` when key/image is missing, invalid, or >5 MB; `"safety_fallback"` if Gemini call/parsing fails, with a sanitized `"error_reason"` field on fallback responses.)*

---

### 5. Analyze Roof (Multipart File Upload) — `POST /api/analyze-roof-upload`
Accepts `multipart/form-data` (`file` field for JPEG/PNG/WEBP <= 5 MB, plus optional `lat` and `lng` form fields) and shares `services/vision.py`.

**Sample Response (`200 OK`):** Same JSON shape as `POST /api/analyze-roof`.

---

### 6. Export 25-Year Cashflow CSV — `POST /api/export-csv`
Accepts the same JSON payload as `POST /api/calculate-roi` and returns a downloadable `text/csv` stream (`solar_roi_cashflow.csv`) with columns `year,savings_inr,tax_saving_inr,cumulative_cashflow_inr` across 25 years.

**Sample Request:**
```json
{
  "area_sqm": 120,
  "usable_percent": 78,
  "building_type": "residential",
  "monthly_bill_inr": 4500
}
```

---

## Local Run & Test Commands (Windows PowerShell, from `backend/`)
```powershell
cd backend
python -m pip install -r requirements.txt -r requirements-dev.txt
python -m pytest test_api.py -v
python -m uvicorn main:app --reload --port 8000
```

## Render Deployment Settings
- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Environment Variable:** `GEMINI_API_KEY` = `<your Gemini API key>`
