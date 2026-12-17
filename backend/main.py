import csv
import io
import json
from pathlib import Path
from typing import Any, Dict, Literal, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from services.irradiance import get_annual_yield_per_kw
from services.roi_engine import calculate_roi_metrics
from services.vision import (
    MAX_IMAGE_BYTES,
    MODEL_NAME,
    analyze_roof_base64,
    analyze_roof_image_bytes,
    is_vision_ready,
    log_and_fallback,
)

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data" / "jaipur_data.json"

load_dotenv(BASE_DIR / ".env")

app = FastAPI(title="Solar ROI API", version="1.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ROIRequest(BaseModel):
    area_sqm: float = Field(..., gt=0, description="Total rooftop area in sq. meters")
    usable_percent: float = Field(78.0, ge=10, le=100)
    building_type: Literal["residential", "industrial"] = "residential"
    monthly_bill_inr: float = Field(..., gt=0)
    lat: Optional[float] = None
    lng: Optional[float] = None
    tax_rate: Optional[float] = Field(None, ge=0, le=1)
    put_to_use_180_days: bool = True
    use_live_irradiance: bool = False
    size_to_bill: bool = True


class AnalyzeRoofRequest(BaseModel):
    image_base64: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None


def load_jaipur_data() -> Dict[str, Any]:
    """Load Jaipur solar constants and demo locations from decoupled JSON config."""
    with DATA_FILE.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _compute_roi(data: ROIRequest) -> Dict[str, Any]:
    cfg = load_jaipur_data()
    default_yield = float(cfg["solar_yield_kwh_per_kw_year"])
    annual_yield_per_kw, yield_source = get_annual_yield_per_kw(
        lat=data.lat,
        lng=data.lng,
        default_yield=default_yield,
        use_live=data.use_live_irradiance,
    )
    return calculate_roi_metrics(
        area_sqm=data.area_sqm,
        usable_percent=data.usable_percent,
        building_type=data.building_type,
        monthly_bill_inr=data.monthly_bill_inr,
        cfg=cfg,
        annual_yield_per_kw=annual_yield_per_kw,
        yield_source=yield_source,
        tax_rate=data.tax_rate,
        put_to_use_180_days=data.put_to_use_180_days,
        size_to_bill=data.size_to_bill,
    )


@app.get("/")
def health_check():
    cfg = load_jaipur_data()
    return {
        "status": "ok",
        "service": "Solar ROI Backend Live",
        "vision_ready": is_vision_ready(),
        "model": MODEL_NAME,
        "locations_count": len(cfg.get("locations", [])),
    }


@app.post("/api/calculate-roi")
def calculate_roi(data: ROIRequest):
    return _compute_roi(data)


@app.post("/api/analyze-roof")
def analyze_roof(data: AnalyzeRoofRequest):
    return analyze_roof_base64(
        image_base64=data.image_base64,
        lat=data.lat,
        lng=data.lng,
    )


@app.post("/api/analyze-roof-upload")
async def analyze_roof_upload(
    file: UploadFile = File(...),
    lat: Optional[float] = Form(None),
    lng: Optional[float] = Form(None),
):
    try:
        image_bytes = await file.read(MAX_IMAGE_BYTES + 1)
    except Exception as exc:
        return log_and_fallback(
            stage="read_upload",
            model="none",
            source="safety_fallback",
            exc=exc,
        )

    return analyze_roof_image_bytes(
        image_bytes=image_bytes,
        mime_type=file.content_type,
        lat=lat,
        lng=lng,
    )


@app.get("/api/demo-locations")
def get_demo_locations():
    cfg = load_jaipur_data()
    return {
        "tariff_rates_inr": cfg["tariff_rates_inr"],
        "locations": cfg["locations"],
    }


@app.post("/api/export-csv")
def export_csv(data: ROIRequest):
    roi = _compute_roi(data)
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["year", "savings_inr", "tax_saving_inr", "cumulative_cashflow_inr"])
    for row in roi["yearly_cashflow"]:
        writer.writerow(
            [
                row["year"],
                row["savings_inr"],
                row["tax_saving_inr"],
                row["cumulative_cashflow_inr"],
            ]
        )
    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="solar_roi_cashflow.csv"'},
    )
