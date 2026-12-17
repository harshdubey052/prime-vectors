"""ROI and FinTech Verification Script for SolarScope 3D / SuryaMap (EN2-26).

Reads solar_data.json and demo_locations.json to verify that Bhavesh's
FinTech engine produces realistic payback numbers for Jaipur residential,
industrial, and institutional scenarios.
"""

import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent


def load_data():
    with open(BASE_DIR / "solar_data.json", "r", encoding="utf-8") as f:
        solar = json.load(f)
    with open(BASE_DIR / "demo_locations.json", "r", encoding="utf-8") as f:
        locations = json.load(f)
    return solar, locations


def calculate_residential_subsidy(capacity_kw: float, solar: dict) -> float:
    """Calculate PM Surya Ghar subsidy in INR (capped at 78,000 for >= 3 kW)."""
    if capacity_kw <= 0:
        return 0.0
    if capacity_kw <= 2:
        return capacity_kw * 30000.0
    if capacity_kw < 3:
        return 60000.0 + (capacity_kw - 2.0) * 18000.0
    return float(solar["subsidy_schemes"]["residential_pm_surya_ghar"]["max_subsidy_cap_inr"])


def evaluate_scenario(
    name: str,
    category: str,
    capacity_kw: float,
    solar: dict,
    cost_per_kw: float | None = None,
    tariff: float | None = None,
    annual_kwh_per_kw: float | None = None,
) -> dict:
    """Run 25-year solar FinTech simulation and return verified metrics."""
    bench = solar["solar_benchmarks_rajasthan"]
    fintech = solar["fintech_defaults"]

    if cost_per_kw is None:
        cost_per_kw = bench["installation_cost_per_kw_inr"][category]["default"]

    tariff_key = "industrial_commercial" if category == "industrial" else category
    if tariff is None:
        tariff = solar["electricity_tariffs_jaipur_jvvnl"][tariff_key]["default_inr_per_kwh"]

    if annual_kwh_per_kw is None:
        annual_kwh_per_kw = bench["generation"]["annual_kwh_per_kw_default"]

    gross_capex = capacity_kw * cost_per_kw
    subsidy = calculate_residential_subsidy(capacity_kw, solar) if category == "residential" else 0.0

    # 40% Accelerated Depreciation (Year-1 tax shield for industrial/commercial)
    ad_rate = solar["subsidy_schemes"]["industrial_commercial"]["accelerated_depreciation_rate"]
    tax_rate = solar["subsidy_schemes"]["industrial_commercial"]["corporate_tax_rate_default"]
    year1_ad_tax_benefit = (gross_capex * ad_rate * tax_rate) if category == "industrial" else 0.0

    net_capex = gross_capex - subsidy - year1_ad_tax_benefit

    year1_gen_kwh = capacity_kw * annual_kwh_per_kw
    year1_gross_savings = year1_gen_kwh * tariff
    annual_om = gross_capex * fintech["annual_om_cost_pct_of_capex"]
    year1_net_savings = year1_gross_savings - annual_om

    simple_payback_years = net_capex / year1_net_savings

    # 25-year cumulative cashflow with 0.5%/yr degradation & 3%/yr tariff escalation
    degradation = bench["generation"]["annual_degradation_rate"]
    escalation = fintech["annual_tariff_escalation_rate"]
    lifespan = bench["generation"]["system_lifespan_years"]

    cumulative_net = -net_capex
    discounted_payback_year = None
    total_25yr_kwh = 0.0
    total_25yr_gross_savings = 0.0

    for year in range(1, lifespan + 1):
        yr_kwh = year1_gen_kwh * ((1.0 - degradation) ** (year - 1))
        yr_tariff = tariff * ((1.0 + escalation) ** (year - 1))
        yr_savings = yr_kwh * yr_tariff - annual_om
        total_25yr_kwh += yr_kwh
        total_25yr_gross_savings += yr_savings
        prev_cum = cumulative_net
        cumulative_net += yr_savings
        if discounted_payback_year is None and cumulative_net >= 0:
            fraction = abs(prev_cum) / yr_savings
            discounted_payback_year = (year - 1) + fraction

    panel_count = round(capacity_kw * 1000 / bench["panel_specs"]["rated_power_watts"])
    panel_footprint_sqm = panel_count * bench["panel_specs"]["panel_area_sqm"]
    co2_offset_tons_25yr = (total_25yr_kwh * bench["environmental_impact"]["grid_emission_factor_kg_co2_per_kwh"]) / 1000.0

    return {
        "name": name,
        "category": category,
        "capacity_kw": capacity_kw,
        "panels_550w": panel_count,
        "panel_footprint_sqm": round(panel_footprint_sqm, 1),
        "gross_capex_inr": round(gross_capex),
        "subsidy_inr": round(subsidy),
        "year1_ad_tax_shield_inr": round(year1_ad_tax_benefit),
        "net_capex_inr": round(net_capex),
        "year1_kwh": round(year1_gen_kwh),
        "year1_net_savings_inr": round(year1_net_savings),
        "simple_payback_years": round(simple_payback_years, 2),
        "cashflow_payback_years": round(discounted_payback_year or lifespan, 2),
        "net_25yr_profit_inr": round(cumulative_net),
        "co2_offset_tons_25yr": round(co2_offset_tons_25yr, 1),
    }


def main():
    solar, locations = load_data()

    scenarios = [
        evaluate_scenario("Residential Default (5 kW, Malviya Nagar)", "residential", 5.0, solar),
        evaluate_scenario(
            "Residential Conservative (5 kW @ ₹55k/kW, ₹7/unit, 1500 kWh/kW)",
            "residential",
            5.0,
            solar,
            cost_per_kw=55000,
            tariff=7.0,
            annual_kwh_per_kw=1500,
        ),
        evaluate_scenario("Industrial Default (100 kW, Sitapura)", "industrial", 100.0, solar),
        evaluate_scenario(
            "Industrial Conservative (100 kW @ ₹45k/kW, ₹9/unit, 1500 kWh/kW)",
            "industrial",
            100.0,
            solar,
            cost_per_kw=45000,
            tariff=9.0,
            annual_kwh_per_kw=1500,
        ),
        evaluate_scenario("Institutional (60 kW, MNIT Jaipur)", "institutional", 60.0, solar),
    ]

    print("=" * 78)
    print("SOLARSCOPE 3D / SURYAMAP — JAIPUR FINTECH & ROI VERIFICATION")
    print("=" * 78)
    for res in scenarios:
        print(f"\n[{res['name']}]")
        print(f"  Capacity       : {res['capacity_kw']} kW ({res['panels_550w']} panels @ 550W, {res['panel_footprint_sqm']} sq.m)")
        print(f"  Gross CapEx    : INR {res['gross_capex_inr']:,}")
        print(f"  Subsidy        : INR {res['subsidy_inr']:,}")
        print(f"  Yr-1 AD Benefit: INR {res['year1_ad_tax_shield_inr']:,}")
        print(f"  Net CapEx      : INR {res['net_capex_inr']:,}")
        print(f"  Year-1 Gen     : {res['year1_kwh']:,} kWh | Net Savings: INR {res['year1_net_savings_inr']:,}/yr")
        print(f"  Simple Payback : {res['simple_payback_years']} yrs | Cashflow Payback: {res['cashflow_payback_years']} yrs")
        print(f"  25-Yr Net Gain : INR {res['net_25yr_profit_inr']:,} | CO2 Offset: {res['co2_offset_tons_25yr']} tons")

    print("\n" + "=" * 78)
    print(f"Verified {len(locations['locations'])} demo locations in demo_locations.json")
    for loc in locations["locations"]:
        print(f"  - {loc['label']}: ({loc['lat']}, {loc['lng']}) -> {loc['demo_presets']['recommended_capacity_kw']} kW")


if __name__ == "__main__":
    main()
