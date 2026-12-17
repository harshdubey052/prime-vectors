# Pitch Script, Live Verified Numbers & Judge Q&A — ROOFWISE / SolarScope 3D (EN2-26)

---

## 1. Live Backend Verified Demo Numbers (100% Synced with Render API)
> **Live API Swagger Docs:** `https://prime-vectors.onrender.com/docs`

### Primary Stage Demo: Vidyadhar Nagar Home (Jaipur — Residential)
- **Inputs:** `120 m²` rooftop, `78%` usable area, `₹4,500/mo` electricity bill (`₹8/kWh` JVVNL tariff)
- **System Size:** **`4.4 kW` (`8 panels` @ 550W)** — smart-sized to electricity bill (no wasted oversizing)
- **Live Solar Yield:** **`1,449.5 kWh/kW/yr`** (fetched live from **European Commission PVGIS 5.3** satellite API — zero static guesswork)
- **Installation Cost:** **`₹2,42,000`** (`₹55,000/kW`)
- **PM Surya Ghar Subsidy:** **`₹78,000`**
- **Net Effective Cost:** **`₹1,64,000`**
- **Payback Period:** **`3.1 Years`**
- **25-Year Net Profit:** **`₹15.75 Lakh` (`₹15,75,426`)** *(with 0.5%/yr degradation & 3%/yr tariff escalation)*
- **CO₂ Saved (25 Yrs):** **`130.7 Tons`**

### Other 2 Pre-Loaded Jaipur Demo Sites (Commercial / Institutional)
- **Arya College Campus, Kukas** (`850 m²`, `₹1,50,000/mo` bill, `₹9.5/kWh`):
  - **`130.35 kW`** (`237` panels) | Install: `₹62,56,800` | 5-Yr 40% WDV Accelerated Depreciation Tax Shield: **`₹14,42,568`** | Net Cost: `₹48,14,232` | Payback: **`2.8 Years`** | 25-Yr Profit: **`₹5.64 Crore`**
- **Sitapura Industrial Unit** (`600 m²`, `₹95,000/mo` bill, `₹9.5/kWh`):
  - **`82.5 kW`** (`150` panels) | Install: `₹39,60,000` | 5-Yr 40% WDV Accelerated Depreciation Tax Shield: **`₹9,13,018`** | Net Cost: `₹30,46,982` | Payback: **`2.8 Years`** | 25-Yr Profit: **`₹3.57 Crore`**

---

## 2. 3-Minute Hackathon Pitch Script (Stage Delivery)

- **[0:00 – 0:25] Slide 1 & 2 (Hook & Problem):**
  > "Good evening judges! We are Team PRIME VECTORS presenting **ROOFWISE (SolarScope 3D)** for Problem Code **EN2-26**. Today in India, homeowners and factories guess their solar kW capacity before buying. Water tanks, HVAC units, parapets, and shadows eat 25–40% of flat rooftops—and static guesses cause financial loss."

- **[0:25 – 0:55] Slide 3 & 4 (Live Core Tech Stack):**
  > "We solved this with a live deployed FastAPI engine hosted on Render (`prime-vectors.onrender.com/docs`). First, **Gemini 3.5 Flash Lite**—with built-in auto-retry and safety fallback—analyzes rooftop imagery to detect usable area %, obstacles like water tanks and HVAC, and shadow risk. Next, we fetch **live coordinate-based solar yield from European Commission PVGIS 5.3** (`1,449.5 kWh/kW/yr` in Jaipur)—no hardcoded guesses! Finally, our FinTech engine applies **JVVNL tariffs**, **PM Surya Ghar subsidy**, and **40% Accelerated Depreciation**."

- **[0:55 – 1:55] Slide 5 & 8 (LIVE DEMO — Vidyadhar Nagar + Sitapura + Arya College):**
  > "Let's check our live verified Jaipur numbers! Starting with **Vidyadhar Nagar Home** (`120 m²`, `₹4,500/month` bill): our engine smart-sizes it to **`4.4 kW` (`8 panels`)** using live PVGIS yield (`1,449.5 kWh/kW/yr`). After the **`₹78,000` PM Surya Ghar subsidy**, net cost drops from `₹2,42,000` to **`₹1,64,000`**, paying back in just **`3.1 years`** with **`₹15.75 Lakh` 25-year net profit** and **`130.7 tons` CO₂ saved**.
  > And when we switch to **Sitapura Industrial Unit** (`₹95k/month` bill) or **Arya College Campus, Kukas** (`₹1.5L/month` bill): commercial roofs get zero subsidy, **par 40% Accelerated Depreciation tax benefit milta hai**, bringing payback down to **`2.8 years`**, plus users can export a **downloadable CSV report**."

- **[1:55 – 2:35] Slide 6 & 9 (LiDAR Upgrade Honesty & Business Model):**
  > "To be 100% transparent: free residential LiDAR is scarce in India today, so our live MVP pairs **Gemini Vision + PVGIS 5.3 satellite irradiance** for instant pan-India scale, while our backend is modular and **`.las` DSM ready** for ISRO or OpenTopography LiDAR. We monetize via **B2B SaaS (`₹4,999/month`) and qualified lead fees (`₹500–₹1,500`)** for Solar EPC installers."

- **[2:35 – 3:00] Slide 10 (Close):**
  > "ROOFWISE turns any roof into a live, measurable solar investment decision. Thank you—we're ready for Q&A!"

---

## 3. Judge Q&A Prep (Crisp, Ready Answers)

### Q1: "Raw LiDAR kahan hai?"
> "Sir/Ma'am, India mein free residential LiDAR availability abhi limited hai, isliye humne **Gemini 3.5 Flash Lite AI Vision + European Commission PVGIS 5.3 live satellite irradiance** se scalable, real-time alternative banaya hai jo abhi live Render backend par chal raha hai. Saath hi architecture **LiDAR `.las` DSM ready** hai—ISRO ya OpenTopography data seedha plug-in kiya ja sakta hai."

### Q2: "Aapke numbers static/mock hain ya live?"
> "100% live aur tested hain! Hamara FastAPI backend Render par hosted hai (`https://prime-vectors.onrender.com/docs`). Irradiance **EU PVGIS 5.3 API** se live coordinates ke hisaab se aati hai (`1,449.5 kWh/kW/yr` for Jaipur), AI Vision **Gemini 3.5 Flash Lite** auto-retry ke saath chalta hai, aur sizing customer ke monthly bill aur JVVNL tariff se smart-calculate hoti hai."

### Q3: "Net-metering aur Accelerated Depreciation se ROI itna fast kaise hai?"
> "Residential mein din ki extra bijli JVVNL grid ko export hoti hai aur bill sirf net difference ka aata hai—plus **`₹78,000` PM Surya Ghar subsidy** se Vidyadhar Nagar Home ka payback **`3.1 years`** aata hai. Industrial/Commercial (Sitapura / Arya College) mein subsidy nahi hoti, par **`₹9.5/kWh` tariff** aur **5-year 40% WDV Accelerated Depreciation tax shield** se payback **`2.8 years`** mein ho jaata hai."

### Q4: "Paise kaise kamaoge?"
> "Solar EPC installers ko **B2B SaaS (`₹4,999/mo`)** aur **pre-qualified lead qualification (`₹500–₹1,500/lead`)** bechkar—plus NBFC solar loan underwriting API ke through."
