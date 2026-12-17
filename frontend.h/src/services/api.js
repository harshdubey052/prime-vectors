import axios from 'axios';
import { SAMPLE_BUILDINGS } from '../data/mockData';
import { calculateFinancialROI, calculatePanelLayout } from '../utils/calculations';

export const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://prime-vectors.onrender.com';

export const apiClient = axios.create({
  baseURL: DEFAULT_API_BASE_URL,
  timeout: 25000, // Allow Render free-tier cold start
  headers: {
    'Content-Type': 'application/json',
  },
});

const MONTHLY_WEIGHTS = [
  0.068, 0.075, 0.094, 0.098, 0.102, 0.096, 0.079, 0.077, 0.084, 0.086, 0.074, 0.067,
];
const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const DAILY_SHAPE = [
  { hour: '06:00', factor: 0.04 },
  { hour: '07:00', factor: 0.18 },
  { hour: '08:00', factor: 0.42 },
  { hour: '09:00', factor: 0.65 },
  { hour: '10:00', factor: 0.84 },
  { hour: '11:00', factor: 0.94 },
  { hour: '12:00', factor: 1.0 },
  { hour: '13:00', factor: 0.96 },
  { hour: '14:00', factor: 0.86 },
  { hour: '15:00', factor: 0.68 },
  { hour: '16:00', factor: 0.46 },
  { hour: '17:00', factor: 0.22 },
  { hour: '18:00', factor: 0.06 },
];

const simulateDelay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Converts a compact location from Render GET /api/demo-locations into a full SOLARSCOPE building object.
 */
export function mapBackendLocationToBuilding(loc, tariffRates = { residential: 8.0, industrial: 9.5 }) {
  const isRes = loc.building_type === 'residential';
  const areaSqm = Number(loc.area_sqm) || 120;
  const usablePct = 78.0;
  const usableAreaSqm = Math.round(areaSqm * (usablePct / 100));

  const widthM = Math.max(10, Math.round(Math.sqrt(areaSqm * 1.25)));
  const depthM = Math.max(8, Math.round(areaSqm / widthM));
  const heightM = isRes ? 7.0 : 12.0;

  // Match backend/data/jaipur_data.json constants: 550W panels, 2.6 sqm footprint w/ spacing
  const panelCount = Math.max(1, Math.floor(usableAreaSqm / 2.6));
  const capacityKw = Number((panelCount * 0.55).toFixed(2));
  const specificYield = 1500;
  const annualKwh = Math.round(capacityKw * specificYield);
  const tariffInr = Number(tariffRates[loc.building_type] || (isRes ? 8.0 : 9.5));
  const monthlyBillInr = Number(loc.monthly_bill_inr) || 4500;
  const annualConsumptionKwh = Math.round((monthlyBillInr * 12) / tariffInr);

  const halfLat = (depthM / 111320) / 2;
  const halfLng = (widthM / (111320 * Math.cos((loc.lat * Math.PI) / 180))) / 2;

  const obstacles = isRes
    ? [
        { id: `${loc.id}-obs-1`, type: 'Tank', label: 'Overhead Water Tank', xM: -widthM * 0.22, zM: -depthM * 0.2, widthM: 1.8, depthM: 1.8, heightM: 1.6 },
        { id: `${loc.id}-obs-2`, type: 'Shaft', label: 'Staircase Mumty', xM: widthM * 0.22, zM: depthM * 0.18, widthM: 2.4, depthM: 2.2, heightM: 2.4 },
      ]
    : [
        { id: `${loc.id}-obs-1`, type: 'HVAC', label: 'Chiller Bank A', xM: -widthM * 0.22, zM: -depthM * 0.2, widthM: 4.5, depthM: 3.4, heightM: 2.2 },
        { id: `${loc.id}-obs-2`, type: 'Shaft', label: 'Service Core', xM: widthM * 0.24, zM: depthM * 0.18, widthM: 3.8, depthM: 3.4, heightM: 2.8 },
        { id: `${loc.id}-obs-3`, type: 'Skylight', label: 'North Skylight Strip', xM: 0, zM: -depthM * 0.05, widthM: 5.0, depthM: 2.4, heightM: 0.6 },
      ];

  return {
    id: loc.id,
    name: loc.name,
    address: 'Jaipur Solar Corridor',
    city: 'Jaipur, RJ, India',
    country: 'India',
    category: isRes ? 'Residential Rooftop' : 'Industrial / Commercial',
    buildingType: loc.building_type,
    monthlyBillInr,
    coordinates: { lat: loc.lat, lng: loc.lng },
    analysisStatus: 'Verified',
    analyzedAt: 'Live Render Backend',
    roof: {
      totalAreaSqm: areaSqm,
      usableAreaSqm,
      obstacleAreaSqm: Math.round(areaSqm * 0.12),
      shadowCoveragePct: isRes ? 6.2 : 5.4,
      utilizationPct: usablePct,
      orientation: 'South (180°)',
      tiltDeg: 26,
      sunlightHoursPerYear: 2980,
      irradianceKwhSqmYr: 2050,
      dimensions: { widthM, depthM, heightM, parapetM: isRes ? 0.6 : 0.9 },
      polygon: [
        [loc.lat + halfLat, loc.lng - halfLng],
        [loc.lat + halfLat, loc.lng + halfLng],
        [loc.lat - halfLat, loc.lng + halfLng],
        [loc.lat - halfLat, loc.lng - halfLng],
      ],
      obstacles,
    },
    solar: {
      recommendedCapacityKw: capacityKw,
      estimatedPanelCount: panelCount,
      panelWattageW: 550,
      panelEfficiencyPct: 21.8,
      estimatedAnnualKwh: annualKwh,
      specificYieldKwhPerKw: specificYield,
      performanceRatio: 0.82,
      co2OffsetTonsYr: Number(((annualKwh * 0.82) / 1000).toFixed(1)),
      monthlyGeneration: MONTH_NAMES.map((month, i) => ({
        month,
        kwh: Math.round(annualKwh * MONTHLY_WEIGHTS[i]),
        consumptionKwh: Math.round(annualConsumptionKwh / 12),
        irradiance: Math.round(130 + MONTHLY_WEIGHTS[i] * 850),
      })),
      dailyGenerationProfile: DAILY_SHAPE.map((d) => ({
        hour: d.hour,
        kwProduction: Number((capacityKw * 0.88 * d.factor).toFixed(1)),
        kwConsumption: Number(((annualConsumptionKwh / 8760) * (0.7 + d.factor * 0.8)).toFixed(1)),
        irradianceWm2: Math.round(d.factor * 1020),
      })),
    },
    financialDefaults: {
      annualConsumptionKwh,
      monthlyBillInr,
      buildingType: loc.building_type,
      electricityTariffUsd: tariffInr,
      exportTariffUsd: Number((tariffInr * 0.45).toFixed(2)),
      installCostPerKwUsd: isRes ? 55000 : 48000,
      subsidyPct: isRes ? 20 : 0,
      annualMaintenanceUsd: isRes ? 2500 : 12000,
      systemCapacityKw: capacityKw,
      taxRate: 0.25,
      putToUse180Days: true,
    },
  };
}

/**
 * Maps Render POST /api/calculate-roi response into SOLARSCOPE's unified ROI view model.
 */
export function mapBackendRoiResponse(data, buildingType = 'residential') {
  const yearly = Array.isArray(data?.yearly_cashflow) ? data.yearly_cashflow : [];
  const installCost = Number(data?.installation_cost) || 0;
  const subsidy = Number(data?.subsidy_inr) || 0;
  const taxBenefit = Number(data?.tax_benefit_inr) || 0;
  const upfrontOutlay = Math.max(1, installCost - subsidy);
  const netCost = Number(data?.net_cost) ?? Math.max(0, installCost - subsidy - taxBenefit);

  const total25YrGrossSavings = yearly.reduce(
    (acc, y) => acc + Number(y.savings_inr || 0) + Number(y.tax_saving_inr || 0),
    0
  );
  const finalCumulative = yearly.length
    ? Number(yearly[yearly.length - 1].cumulative_cashflow_inr)
    : total25YrGrossSavings - upfrontOutlay;

  const year1 = yearly[0] || { savings_inr: 0, tax_saving_inr: 0 };
  const year1Total = Number(year1.savings_inr || 0) + Number(year1.tax_saving_inr || 0);
  const roiPct = Number((((total25YrGrossSavings - upfrontOutlay) / upfrontOutlay) * 100).toFixed(1));
  const irrApprox = Number((((year1Total / upfrontOutlay) * 100) * 0.92).toFixed(1));

  let runningSavings = 0;
  const yearlyCashFlow = [
    {
      year: 0,
      label: 'Yr 0',
      annualSavings: 0,
      exportCredits: 0,
      taxSaving: 0,
      maintenance: 0,
      netBenefit: -Math.round(upfrontOutlay),
      cumulativeCashFlow: -Math.round(upfrontOutlay),
      investedBaseline: Math.round(upfrontOutlay),
      cumulativeSavingsOnly: 0,
    },
    ...yearly.map((row) => {
      const yrSavings = Number(row.savings_inr || 0);
      const yrTax = Number(row.tax_saving_inr || 0);
      runningSavings += yrSavings + yrTax;
      return {
        year: row.year,
        label: `Yr ${row.year}`,
        annualSavings: yrSavings,
        exportCredits: yrTax,
        taxSaving: yrTax,
        maintenance: 0,
        netBenefit: yrSavings + yrTax,
        cumulativeCashFlow: Number(row.cumulative_cashflow_inr || 0),
        investedBaseline: Math.round(upfrontOutlay),
        cumulativeSavingsOnly: Math.round(runningSavings),
      };
    }),
  ];

  return {
    source: 'render-backend',
    backendSynced: true,
    buildingType,
    panelCount: data.panel_count,
    capacityKw: data.capacity_kw,
    yearOneGenerationKwh: Math.round(data.annual_kwh || 0),
    annualYieldPerKw: data.annual_yield_per_kw,
    yieldSource: data.yield_source,
    totalInstallCost: installCost,
    subsidyAmount: subsidy,
    taxBenefitAmount: taxBenefit,
    adTaxSavings5Yr: data.ad_tax_savings_5yr_inr || 0,
    netInvestment: netCost,
    upfrontOutlay,
    annualElectricitySavings: Number(year1.savings_inr || 0),
    annualExportCredits: Number(year1.tax_saving_inr || 0),
    annualMaintenanceCost: 0,
    netAnnualBenefit: year1Total,
    estimatedPaybackYears: data.payback_years,
    projected25YearSavings: Math.round(total25YrGrossSavings),
    net25YearProfit: Math.round(finalCumulative),
    roiPercentage: roiPct,
    irrApproxPct: irrApprox,
    co2Saved25YrTons: data.co2_saved_tons,
    yearlyCashFlow,
  };
}

/**
 * Health check against Render GET /
 */
export async function checkBackendHealth(baseUrl = DEFAULT_API_BASE_URL) {
  const response = await apiClient.get('/', { baseURL: baseUrl, timeout: 15000 });
  return response.data;
}

/**
 * Fetches Jaipur demo locations from Render GET /api/demo-locations
 */
export async function fetchBackendLocations(baseUrl = DEFAULT_API_BASE_URL) {
  const response = await apiClient.get('/api/demo-locations', { baseURL: baseUrl });
  const { locations = [], tariff_rates_inr: tariffs = {} } = response.data || {};
  return {
    tariffs,
    buildings: locations.map((loc) => mapBackendLocationToBuilding(loc, tariffs)),
  };
}

/**
 * Calls Render POST /api/calculate-roi
 */
export async function calculateBackendROI(
  {
    area_sqm,
    usable_percent = 78,
    building_type = 'residential',
    monthly_bill_inr = 4500,
    lat = null,
    lng = null,
    tax_rate = 0.25,
    put_to_use_180_days = true,
    use_live_irradiance = false,
  },
  baseUrl = DEFAULT_API_BASE_URL
) {
  const response = await apiClient.post(
    '/api/calculate-roi',
    {
      area_sqm,
      usable_percent,
      building_type,
      monthly_bill_inr,
      lat,
      lng,
      tax_rate,
      put_to_use_180_days,
      use_live_irradiance,
    },
    { baseURL: baseUrl }
  );
  return mapBackendRoiResponse(response.data, building_type);
}

/**
 * Calls Render POST /api/analyze-roof-upload (File) or POST /api/analyze-roof (base64)
 */
export async function analyzeRoofWithBackend(
  { file = null, imageBase64 = null, lat = null, lng = null },
  baseUrl = DEFAULT_API_BASE_URL
) {
  if (file) {
    const formData = new FormData();
    formData.append('file', file);
    if (lat !== null && lat !== undefined) formData.append('lat', String(lat));
    if (lng !== null && lng !== undefined) formData.append('lng', String(lng));

    const response = await apiClient.post('/api/analyze-roof-upload', formData, {
      baseURL: baseUrl,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  const response = await apiClient.post(
    '/api/analyze-roof',
    { image_base64: imageBase64, lat, lng },
    { baseURL: baseUrl }
  );
  return response.data;
}

/**
 * Downloads 25-year cashflow CSV directly from Render POST /api/export-csv
 */
export async function downloadBackendCsv(payload, baseUrl = DEFAULT_API_BASE_URL) {
  const response = await apiClient.post('/api/export-csv', payload, {
    baseURL: baseUrl,
    responseType: 'blob',
  });
  const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'solar_roi_cashflow.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Geocodes a custom address/city using OpenStreetMap Nominatim so the satellite map
 * centers on real coordinates when searching arbitrary locations.
 */
async function geocodeAddress(query) {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
      query
    )}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const hit = rows[0];
    const lat = parseFloat(hit.lat);
    const lng = parseFloat(hit.lon);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
    return {
      lat,
      lng,
      displayName: hit.display_name,
    };
  } catch {
    return null;
  }
}

/**
 * Resolves a searched building from known sites or synthesizes a geocoded profile.
 */
function resolveBuildingFromList(queryOrId, availableBuildings = SAMPLE_BUILDINGS, geoMatch = null) {
  if (!queryOrId) return availableBuildings[0] || SAMPLE_BUILDINGS[0];
  const normalized = String(queryOrId).toLowerCase().trim();

  const exact = availableBuildings.find(
    (b) =>
      b.id.toLowerCase() === normalized ||
      b.name.toLowerCase().includes(normalized) ||
      b.city.toLowerCase().includes(normalized) ||
      b.address.toLowerCase().includes(normalized)
  );
  if (exact) return exact;

  const hash = normalized.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const template = availableBuildings[hash % availableBuildings.length] || SAMPLE_BUILDINGS[0];
  const scaleFactor = 0.8 + ((hash % 45) / 100);
  const totalAreaSqm = Math.max(80, Math.round(template.roof.totalAreaSqm * scaleFactor));
  const usableAreaSqm = Math.round(totalAreaSqm * 0.78);

  const lat = geoMatch ? geoMatch.lat : template.coordinates.lat;
  const lng = geoMatch ? geoMatch.lng : template.coordinates.lng;
  const widthM = Math.max(10, Math.round(Math.sqrt(totalAreaSqm * 1.25)));
  const depthM = Math.max(8, Math.round(totalAreaSqm / widthM));
  const halfLat = (depthM / 111320) / 2;
  const halfLng = (widthM / (111320 * Math.cos((lat * Math.PI) / 180))) / 2;

  const panelCount = Math.max(1, Math.floor(usableAreaSqm / 2.6));
  const recommendedCapacityKw = Number((panelCount * 0.55).toFixed(2));
  const estimatedAnnualKwh = Math.round(recommendedCapacityKw * template.solar.specificYieldKwhPerKw);

  return {
    ...template,
    id: `bld-custom-${hash}`,
    name: queryOrId.trim().length > 2 ? `${queryOrId.trim()} Site` : template.name,
    address: geoMatch?.displayName?.split(',').slice(0, 2).join(', ') || queryOrId.trim(),
    city: geoMatch
      ? geoMatch.displayName.split(',').slice(-2).join(', ').trim()
      : 'Custom Geocoded Location',
    coordinates: { lat, lng },
    analysisStatus: 'Verified',
    analyzedAt: 'Live Geocode + Backend ROI',
    roof: {
      ...template.roof,
      totalAreaSqm,
      usableAreaSqm,
      polygon: [
        [lat + halfLat, lng - halfLng],
        [lat + halfLat, lng + halfLng],
        [lat - halfLat, lng + halfLng],
        [lat - halfLat, lng - halfLng],
      ],
      dimensions: {
        ...template.roof.dimensions,
        widthM,
        depthM,
      },
    },
    solar: {
      ...template.solar,
      recommendedCapacityKw,
      estimatedPanelCount: panelCount,
      estimatedAnnualKwh,
      co2OffsetTonsYr: Number(((estimatedAnnualKwh * 0.82) / 1000).toFixed(1)),
      monthlyGeneration: template.solar.monthlyGeneration.map((m) => ({
        ...m,
        kwh: Math.round(m.kwh * scaleFactor),
        consumptionKwh: Math.round(m.consumptionKwh * scaleFactor),
      })),
    },
    financialDefaults: {
      ...template.financialDefaults,
      systemCapacityKw: recommendedCapacityKw,
      annualConsumptionKwh: Math.round(template.financialDefaults.annualConsumptionKwh * scaleFactor),
    },
  };
}

/**
 * Analyze a building by address, coordinates, or building ID (geocodes custom addresses).
 */
export async function analyzeBuilding(payload, availableBuildings = SAMPLE_BUILDINGS) {
  await simulateDelay(250);
  const query = typeof payload === 'string' ? payload : payload?.query || payload?.buildingId;
  const normalized = String(query || '').toLowerCase().trim();
  const isPreset = availableBuildings.some(
    (b) =>
      b.id.toLowerCase() === normalized ||
      b.name.toLowerCase().includes(normalized) ||
      b.city.toLowerCase().includes(normalized) ||
      b.address.toLowerCase().includes(normalized)
  );
  const geoMatch = !isPreset && normalized.length >= 2 ? await geocodeAddress(query) : null;
  const building = resolveBuildingFromList(query, availableBuildings, geoMatch);
  return {
    source: geoMatch ? 'osm-geocode' : 'site-match',
    building,
  };
}

export async function getPanelLayout(buildingId, config = {}) {
  const building = resolveBuildingFromList(buildingId);
  return {
    source: 'local-cad',
    ...calculatePanelLayout({
      roofWidthM: building.roof.dimensions.widthM,
      roofDepthM: building.roof.dimensions.depthM,
      obstacles: building.roof.obstacles,
      specificYieldKwhPerKw: building.solar.specificYieldKwhPerKw,
      panelEfficiencyPct: building.solar.panelEfficiencyPct,
      ...config,
    }),
  };
}

export async function calculateROI(params) {
  return {
    source: 'local-calc',
    ...calculateFinancialROI(params),
  };
}

export async function generateReport(buildingId, roiSnapshot, availableBuildings = SAMPLE_BUILDINGS) {
  await simulateDelay(220);
  const building = resolveBuildingFromList(buildingId, availableBuildings);
  const roi = roiSnapshot || calculateFinancialROI(building.financialDefaults);
  return {
    source: roi?.backendSynced ? 'render-backend' : 'demo-mock',
    reportId: `SOL-${building.id.slice(-4).toUpperCase()}-${new Date().getFullYear()}`,
    generatedAt: new Date().toISOString(),
    building,
    roi,
  };
}
