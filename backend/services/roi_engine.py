from typing import Any, Dict, List, Optional


def calculate_residential_subsidy(capacity_kw: float) -> int:
    """PM Surya Ghar slab: Rs 30k/kW up to 2 kW, Rs 18k/kW for 2-3 kW, capped at Rs 78k."""
    if capacity_kw <= 2.0:
        return round(capacity_kw * 30000)
    if capacity_kw <= 3.0:
        return round(60000 + (capacity_kw - 2.0) * 18000)
    return 78000


def calculate_wdv_ad_schedule(
    installation_cost: float,
    accelerated_depreciation_rate: float = 0.40,
    tax_rate: float = 0.25,
    put_to_use_180_days: bool = True,
) -> List[int]:
    """Compute 5-year 40% WDV Accelerated Depreciation tax savings under Sec 33, Income-tax Act 2025."""
    wdv = float(installation_cost)
    year1_rate = (
        accelerated_depreciation_rate
        if put_to_use_180_days
        else accelerated_depreciation_rate * 0.5
    )
    schedule: List[int] = []
    for year in range(1, 6):
        rate = year1_rate if year == 1 else accelerated_depreciation_rate
        depreciation = wdv * rate
        schedule.append(round(depreciation * tax_rate))
        wdv -= depreciation
    return schedule


def calculate_roi_metrics(
    area_sqm: float,
    usable_percent: float,
    building_type: str,
    monthly_bill_inr: float,
    cfg: Dict[str, Any],
    annual_yield_per_kw: float,
    yield_source: str,
    tax_rate: Optional[float] = None,
    put_to_use_180_days: bool = True,
    size_to_bill: bool = True,
) -> Dict[str, Any]:
    """Pure ROI calculation for residential and industrial rooftop solar systems."""
    usable_area = area_sqm * (usable_percent / 100.0)
    panel_area = cfg["panel_area_with_spacing_sqm"]
    panel_kw = cfg["panel_watt_w"] / 1000.0
    tariff_per_kwh = cfg["tariff_rates_inr"][building_type]

    roof_panel_limit = int((usable_area / panel_area) + 1e-9)
    if size_to_bill and tariff_per_kwh > 0 and annual_yield_per_kw > 0:
        demand_kw = (monthly_bill_inr * 12) / tariff_per_kwh / annual_yield_per_kw
        bill_panel_limit = int((demand_kw / panel_kw) + 1e-9)
        panel_count = max(1, min(roof_panel_limit, bill_panel_limit))
    else:
        panel_count = max(1, roof_panel_limit)

    capacity_kw = round(panel_count * panel_kw, 2)
    annual_kwh = round(capacity_kw * annual_yield_per_kw, 1)

    cost_per_kw = cfg["cost_per_kw_inr"][building_type]
    installation_cost = round(capacity_kw * cost_per_kw)

    effective_tax_rate = (
        float(cfg.get("default_tax_rate", 0.25)) if tax_rate is None else float(tax_rate)
    )
    ad_rate = float(cfg.get("accelerated_depreciation_rate", 0.40))

    if building_type == "residential":
        subsidy_inr = calculate_residential_subsidy(capacity_kw)
        ad_schedule_5yr = [0, 0, 0, 0, 0]
        ad_tax_savings_5yr_inr = 0
    else:
        subsidy_inr = 0
        ad_schedule_5yr = calculate_wdv_ad_schedule(
            installation_cost=installation_cost,
            accelerated_depreciation_rate=ad_rate,
            tax_rate=effective_tax_rate,
            put_to_use_180_days=put_to_use_180_days,
        )
        ad_tax_savings_5yr_inr = sum(ad_schedule_5yr)

    tax_benefit_inr = ad_tax_savings_5yr_inr
    net_cost = max(0, installation_cost - subsidy_inr - tax_benefit_inr)

    # Cashflow starts from upfront out-of-pocket cost after subsidy; AD tax savings flow in Years 1-5.
    upfront_outlay = max(0, installation_cost - subsidy_inr)
    cumulative = float(-upfront_outlay)
    payback_years = 0.0 if upfront_outlay == 0 else 25.0
    payback_found = upfront_outlay == 0

    max_annual_bill_savings = monthly_bill_inr * 12
    year1_savings = min(annual_kwh * tariff_per_kwh, max_annual_bill_savings)

    degradation_rate = cfg["degradation_rate"]
    escalation_rate = cfg["tariff_escalation_rate"]
    yearly_cashflow: List[Dict[str, Any]] = []

    for year in range(1, 26):
        degradation = (1 - degradation_rate) ** (year - 1)
        escalation = (1 + escalation_rate) ** (year - 1)
        yearly_saving = round(year1_savings * degradation * escalation)
        tax_saving_inr = ad_schedule_5yr[year - 1] if year <= 5 else 0
        total_year_benefit = yearly_saving + tax_saving_inr
        cumulative += total_year_benefit

        if not payback_found and cumulative >= 0:
            prev_cum = cumulative - total_year_benefit
            fraction = (
                (abs(prev_cum) / total_year_benefit)
                if total_year_benefit > 0
                else 0.0
            )
            payback_years = round((year - 1) + fraction, 1)
            payback_found = True

        yearly_cashflow.append(
            {
                "year": year,
                "savings_inr": yearly_saving,
                "tax_saving_inr": tax_saving_inr,
                "cumulative_cashflow_inr": round(cumulative),
            }
        )

    co2_saved_tons = round((annual_kwh * 25 * cfg["co2_kg_per_kwh"]) / 1000, 1)

    return {
        "panel_count": panel_count,
        "capacity_kw": capacity_kw,
        "annual_kwh": annual_kwh,
        "annual_yield_per_kw": round(float(annual_yield_per_kw), 1),
        "yield_source": yield_source,
        "installation_cost": installation_cost,
        "subsidy_inr": subsidy_inr,
        "tax_benefit_inr": tax_benefit_inr,
        "ad_tax_savings_5yr_inr": ad_tax_savings_5yr_inr,
        "net_cost": net_cost,
        "payback_years": payback_years,
        "co2_saved_tons": co2_saved_tons,
        "yearly_cashflow": yearly_cashflow,
    }
