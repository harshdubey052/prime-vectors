/**
 * Solar engineering, panel placement, and FinTech ROI calculation utilities.
 * All financial and engineering models are isolated here for easy auditing
 * and replacement by backend endpoints when ready.
 */

const PANEL_DIMENSIONS_M = {
  // Standard commercial/residential monocrystalline module footprint
  portrait: { width: 1.13, height: 1.76 },
  landscape: { width: 1.76, height: 1.13 },
};

const ORIENTATION_FACTOR = {
  South: 1.0,
  'South-East': 0.96,
  'South-West': 0.96,
  East: 0.87,
  West: 0.87,
  Flat: 0.93,
};

/**
 * Computes optimal solar panel placement grid on a rectangular rooftop footprint
 * while avoiding obstacles and applying minimum clearance margins.
 */
export function calculatePanelLayout({
  roofWidthM = 42,
  roofDepthM = 28,
  obstacles = [],
  panelWattageW = 450,
  panelSpacingM = 0.25,
  orientation = 'South',
  layoutMode = 'landscape',
  minObstacleClearanceM = 1.0,
  specificYieldKwhPerKw = 1480,
  panelEfficiencyPct = 21.6,
}) {
  const parapetMargin = 1.2;
  const dims = PANEL_DIMENSIONS_M[layoutMode] || PANEL_DIMENSIONS_M.landscape;
  const stepX = dims.width + Number(panelSpacingM);
  const stepZ = dims.height + Number(panelSpacingM) + (orientation === 'Flat' ? 0.15 : 0.45);

  const usableStartX = -roofWidthM / 2 + parapetMargin;
  const usableEndX = roofWidthM / 2 - parapetMargin;
  const usableStartZ = -roofDepthM / 2 + parapetMargin;
  const usableEndZ = roofDepthM / 2 - parapetMargin;

  const placedPanels = [];
  const blockedSlots = [];
  let rowIndex = 0;

  for (let z = usableStartZ; z + dims.height <= usableEndZ; z += stepZ) {
    let colIndex = 0;
    for (let x = usableStartX; x + dims.width <= usableEndX; x += stepX) {
      const pCenterX = x + dims.width / 2;
      const pCenterZ = z + dims.height / 2;

      const collidesObstacle = obstacles.some((obs) => {
        const halfObsW = (obs.widthM || 2) / 2 + Number(minObstacleClearanceM);
        const halfObsD = (obs.depthM || 2) / 2 + Number(minObstacleClearanceM);
        const halfPanW = dims.width / 2;
        const halfPanD = dims.height / 2;

        return (
          Math.abs(pCenterX - obs.xM) < halfObsW + halfPanW &&
          Math.abs(pCenterZ - obs.zM) < halfObsD + halfPanD
        );
      });

      const slot = {
        id: `P-${rowIndex + 1}-${colIndex + 1}`,
        xM: Number(pCenterX.toFixed(2)),
        zM: Number(pCenterZ.toFixed(2)),
        widthM: dims.width,
        depthM: dims.height,
        row: rowIndex,
        col: colIndex,
      };

      if (collidesObstacle) {
        blockedSlots.push(slot);
      } else {
        placedPanels.push(slot);
      }
      colIndex += 1;
    }
    rowIndex += 1;
  }

  const totalRoofArea = roofWidthM * roofDepthM;
  const panelCount = placedPanels.length;
  const activePanelArea = panelCount * dims.width * dims.height;
  const installedCapacityKw = Number(((panelCount * panelWattageW) / 1000).toFixed(2));
  const orientationMultiplier = ORIENTATION_FACTOR[orientation] ?? 0.95;
  const estimatedAnnualKwh = Math.round(
    installedCapacityKw * specificYieldKwhPerKw * orientationMultiplier
  );

  // Typical industrial/commercial efficiency adjustment
  const effectiveEfficiency = Number(
    (panelEfficiencyPct * (panelWattageW / 450) ** 0.15).toFixed(1)
  );

  return {
    placedPanels,
    blockedSlots,
    panelCount,
    panelDimensions: dims,
    totalRoofAreaSqm: Math.round(totalRoofArea),
    activePanelAreaSqm: Math.round(activePanelArea),
    coverageRatioPct: Number(((activePanelArea / totalRoofArea) * 100).toFixed(1)),
    installedCapacityKw,
    panelEfficiencyPct: effectiveEfficiency,
    estimatedAnnualKwh,
    orientationMultiplier,
    co2OffsetTonsYr: Number(((estimatedAnnualKwh * 0.41) / 1000).toFixed(1)),
  };
}

/**
 * Computes full 25-year solar financial ROI, cash flow, payback period, and NPV-style metrics.
 * Note: Results represent illustrative estimates based on user-supplied assumptions.
 */
export function calculateFinancialROI({
  annualConsumptionKwh = 240000,
  electricityTariffUsd = 0.18,
  exportTariffUsd = 0.08,
  installCostPerKwUsd = 1150,
  subsidyPct = 20,
  annualMaintenanceUsd = 1400,
  systemCapacityKw = 140,
  specificYieldKwhPerKw = 1480,
  degradationPctYr = 0.5,
  tariffEscalationPctYr = 2.5,
  projectionYears = 25,
}) {
  const safeCapacity = Math.max(0, Number(systemCapacityKw) || 0);
  const safeCostPerKw = Math.max(0, Number(installCostPerKwUsd) || 0);
  const safeSubsidyPct = Math.min(80, Math.max(0, Number(subsidyPct) || 0));
  const safeTariff = Math.max(0, Number(electricityTariffUsd) || 0);
  const safeExportTariff = Math.max(0, Number(exportTariffUsd) || 0);
  const safeConsumption = Math.max(0, Number(annualConsumptionKwh) || 0);
  const safeMaintenance = Math.max(0, Number(annualMaintenanceUsd) || 0);

  const totalInstallCost = safeCapacity * safeCostPerKw;
  const subsidyAmount = totalInstallCost * (safeSubsidyPct / 100);
  const netInvestment = Math.max(1, totalInstallCost - subsidyAmount);

  const yearOneGenerationKwh = safeCapacity * specificYieldKwhPerKw;
  const selfConsumedKwhYr1 = Math.min(yearOneGenerationKwh, safeConsumption);
  const exportedKwhYr1 = Math.max(0, yearOneGenerationKwh - safeConsumption);

  const annualElectricitySavings = selfConsumedKwhYr1 * safeTariff;
  const annualExportCredits = exportedKwhYr1 * safeExportTariff;
  const netAnnualBenefit = annualElectricitySavings + annualExportCredits - safeMaintenance;

  const yearlyCashFlow = [];
  let cumulativeCashFlow = -netInvestment;
  let total25YearGrossSavings = 0;
  let paybackYears = null;

  yearlyCashFlow.push({
    year: 0,
    label: 'Yr 0',
    annualSavings: 0,
    exportCredits: 0,
    maintenance: 0,
    netBenefit: -Math.round(netInvestment),
    cumulativeCashFlow: Math.round(cumulativeCashFlow),
    investedBaseline: Math.round(netInvestment),
    cumulativeSavingsOnly: 0,
  });

  let cumulativeSavingsOnly = 0;

  for (let yr = 1; yr <= projectionYears; yr += 1) {
    const degradationFactor = (1 - degradationPctYr / 100) ** (yr - 1);
    const tariffFactor = (1 + tariffEscalationPctYr / 100) ** (yr - 1);

    const genKwh = yearOneGenerationKwh * degradationFactor;
    const selfKwh = Math.min(genKwh, safeConsumption);
    const exportKwh = Math.max(0, genKwh - safeConsumption);

    const yrElecSavings = selfKwh * safeTariff * tariffFactor;
    const yrExportCredits = exportKwh * safeExportTariff * tariffFactor;
    const yrMaintenance = safeMaintenance * (1 + 0.015) ** (yr - 1);
    const yrNetBenefit = yrElecSavings + yrExportCredits - yrMaintenance;

    const prevCumulative = cumulativeCashFlow;
    cumulativeCashFlow += yrNetBenefit;
    cumulativeSavingsOnly += yrNetBenefit;
    total25YearGrossSavings += yrNetBenefit;

    if (paybackYears === null && cumulativeCashFlow >= 0 && yrNetBenefit > 0) {
      const fraction = Math.abs(prevCumulative) / yrNetBenefit;
      paybackYears = Number((yr - 1 + fraction).toFixed(1));
    }

    yearlyCashFlow.push({
      year: yr,
      label: `Yr ${yr}`,
      annualSavings: Math.round(yrElecSavings),
      exportCredits: Math.round(yrExportCredits),
      maintenance: Math.round(yrMaintenance),
      netBenefit: Math.round(yrNetBenefit),
      cumulativeCashFlow: Math.round(cumulativeCashFlow),
      investedBaseline: Math.round(netInvestment),
      cumulativeSavingsOnly: Math.round(cumulativeSavingsOnly),
    });
  }

  const roiPercentage = Number(
    (((total25YearGrossSavings - netInvestment) / netInvestment) * 100).toFixed(1)
  );

  const estimatedPaybackYears =
    paybackYears !== null
      ? paybackYears
      : netAnnualBenefit > 0
        ? Number((netInvestment / netAnnualBenefit).toFixed(1))
        : 25;

  const irrApproxPct =
    netAnnualBenefit > 0
      ? Number((((netAnnualBenefit / netInvestment) * 100) * 0.92).toFixed(1))
      : 0;

  return {
    totalInstallCost: Math.round(totalInstallCost),
    subsidyAmount: Math.round(subsidyAmount),
    netInvestment: Math.round(netInvestment),
    yearOneGenerationKwh: Math.round(yearOneGenerationKwh),
    selfConsumedKwhYr1: Math.round(selfConsumedKwhYr1),
    exportedKwhYr1: Math.round(exportedKwhYr1),
    annualElectricitySavings: Math.round(annualElectricitySavings),
    annualExportCredits: Math.round(annualExportCredits),
    annualMaintenanceCost: Math.round(safeMaintenance),
    netAnnualBenefit: Math.round(netAnnualBenefit),
    estimatedPaybackYears,
    projected25YearSavings: Math.round(total25YearGrossSavings),
    net25YearProfit: Math.round(total25YearGrossSavings - netInvestment),
    roiPercentage,
    irrApproxPct,
    yearlyCashFlow,
  };
}
