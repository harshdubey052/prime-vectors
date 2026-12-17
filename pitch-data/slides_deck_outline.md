# Hackathon Presentation Outline (10 Slides) — ROOFWISE / SolarScope 3D (EN2-26)

> **Live Backend Docs:** `https://prime-vectors.onrender.com/docs`  
> **Stage PDF:** [`ROOFWISE_EN2-26_With_Diagrams.pdf`](ROOFWISE_EN2-26_With_Diagrams.pdf)

### Slide 1: Title & Live Production Concept
- **ROOFWISE (SolarScope 3D)** — Problem Code **EN2-26**
- LiDAR + Satellite Rooftop Solar Potential & Live PVGIS ROI Engine
- Concept Diagram: `Gemini 3.5 Flash Lite Vision → EU PVGIS 5.3 Live Yield → FastAPI FinTech Engine → 3.1 Yr Payback & CSV`

### Slide 2: The Problem
- Guesswork sizing wastes CapEx; water tanks, HVAC, parapets & shadows cut usable roof space.
- Diagram: Guesswork (Blind 120 m² estimate) vs. RoofWise Smart Sizing (Bill-matched `4.4 kW` / `8 panels`).

### Slide 3: Our Solution & Core Tech Stack
- **AI Vision:** Gemini 3.5 Flash Lite (auto-retry + safety fallback) — detects usable %, obstacles & shadow risk.
- **Solar Irradiance:** European Commission PVGIS 5.3 live coordinate yield (`1,449.5 kWh/kW/yr`).
- **Finance Engine:** JVVNL tariffs (`₹8/kWh` Res, `₹9.5/kWh` Ind), PM Surya Ghar, 40% Accelerated Depreciation, 25-yr degradation + escalation, CSV report.
- **Live Hosting:** FastAPI on Render (`https://prime-vectors.onrender.com/docs`).

### Slide 4: Geospatial & AI Vision Intelligence
- Annotated Rooftop Segmentation Blueprint showing Parapet Setback, Shadow Risk, Water Tank, HVAC, Safe Walkway & `8 × 550W` Panels (`4.4 kW`).

### Slide 5: Live Verified Demo Output & ROI
- **Vidyadhar Nagar Home (120 m², ₹4,500/mo bill):**
  - `4.4 kW` (`8 panels`) • Live PVGIS Yield: `1,449.5 kWh/kW/yr`
  - Install Cost: `₹2,42,000` − PM Surya Ghar Subsidy: `₹78,000` = Net: `₹1,64,000`
  - Payback: **`3.1 Years`** | 25-Yr Net Profit: **`₹15.75 Lakh` (`₹15,75,426`)** | CO₂ Saved: **`130.7 Tons`**
- **Sitapura Industrial Unit (600 m², ₹95k/mo bill):** `82.5 kW` (`150` panels), `₹9.13L` 40% AD tax shield → **`2.8 Years` Payback**, **`₹3.57 Cr`** 25-Yr Profit.

### Slide 6: Mapping, PVGIS Fusion & LiDAR DSM Upgrade
- Data Fusion Architecture Diagram (`EU PVGIS 5.3 + Gemini Vision + .las LiDAR DSM Plug-in → FastAPI FinTech → 25-Yr Model & CSV`).

### Slide 7: Code & Implementation (1/2) — Live FastAPI Backend
- Code Architecture Diagram + `roi_engine.py` bill-capped sizing & subsidy/AD logic + Render live endpoints.

### Slide 8: Code & Implementation (2/2) — 3 Pre-Loaded Jaipur Demo Sites
1. **Vidyadhar Nagar Home** (Residential — `₹4,500/mo` bill → `4.4 kW`, `3.1 Yrs`)
2. **Arya College Campus, Kukas** (Institutional/Industrial — `₹1.5L/mo` bill → `130.35 kW`, `2.8 Yrs`)
3. **Sitapura Industrial Unit** (Commercial/Industrial — `₹95k/mo` bill → `82.5 kW`, `2.8 Yrs`)

### Slide 9: Impact, Business Model & Ask
- B2B SaaS (`₹4,999/mo`) & Qualified Lead Fee (`₹500–₹1,500/lead`) for Solar EPC Installers + NBFC Solar Loan API.

### Slide 10: Thank You
- Summary Pipeline + `https://prime-vectors.onrender.com/docs` + Team PRIME VECTORS.
