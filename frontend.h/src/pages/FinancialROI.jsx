import React from 'react';
import {
  AlertCircle,
  Calculator,
  Clock,
  DollarSign,
  Download,
  Loader2,
  Radio,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useSolar } from '../context/SolarContext';
import SolarChart from '../components/SolarChart';
import { formatCurrency, formatNumber } from '../utils/formatters';

export function FinancialROI() {
  const {
    activeBuilding,
    roiParams,
    roiResult,
    roiSyncing,
    updateRoiParams,
    resetRoiParams,
    panelLayout,
    useLiveIrradiance,
    setUseLiveIrradiance,
    exportCsvFromBackend,
    settings,
  } = useSolar();

  const isBackendMode = !settings.useMockData;
  const buildingType = roiParams.buildingType || activeBuilding.buildingType || 'residential';

  const investmentVsSavingsData = [
    {
      period: 'Initial Net CapEx',
      Investment: roiResult.netInvestment,
      Savings: 0,
    },
    {
      period: 'Year 5 Cumul.',
      Investment: roiResult.netInvestment,
      Savings: roiResult.yearlyCashFlow[5]?.cumulativeSavingsOnly || 0,
    },
    {
      period: 'Year 10 Cumul.',
      Investment: roiResult.netInvestment,
      Savings: roiResult.yearlyCashFlow[10]?.cumulativeSavingsOnly || 0,
    },
    {
      period: 'Year 25 Cumul.',
      Investment: roiResult.netInvestment,
      Savings: roiResult.projected25YearSavings,
    },
  ];

  const paybackProgressPct = Math.min(
    100,
    Math.round((roiResult.estimatedPaybackYears / 25) * 100)
  );

  const handleNumberChange = (field) => (e) => {
    const val = parseFloat(e.target.value);
    updateRoiParams({ [field]: Number.isNaN(val) ? 0 : val });
  };

  return (
    <div className="space-y-6">
      {/* Backend Status & Disclaimer Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BC9C54]/45 bg-[#BC9C54]/12 px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 text-solar-text">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#B34518]" />
          <span>
            {roiResult.backendSynced ? (
              <>
                <strong>Live Render ROI Engine ({roiResult.yieldSource}):</strong> Computed via{' '}
                <code className="font-mono">POST /api/calculate-roi</code> using Jaipur tariffs, PM Surya Ghar / 40% WDV Accelerated Depreciation slabs.
              </>
            ) : (
              <>
                <strong>Illustrative Financial Estimates:</strong> Sample tariff, subsidy, and escalation figures are configurable planning assumptions.
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {roiSyncing && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#32554F]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Syncing Render...
            </span>
          )}
          {isBackendMode && (
            <button
              type="button"
              onClick={exportCsvFromBackend}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#32554F]/40 bg-[#FEFEFE] px-3 py-1.5 font-medium text-[#32554F] transition hover:bg-[#EDF1EE]"
            >
              <Download className="h-3.5 w-3.5" />
              Export Backend CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => updateRoiParams({ systemCapacityKw: panelLayout.installedCapacityKw })}
            className="rounded-lg bg-[#080809] px-3 py-1.5 font-medium text-[#FEFEFE] transition hover:bg-[#32554F]"
          >
            Sync Layout ({panelLayout.installedCapacityKw} kW)
          </button>
        </div>
      </div>

      {/* Top Financial Summary KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel">
          <p className="text-[11px] uppercase tracking-wider text-solar-muted">Net Investment</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-solar-text">
            {formatCurrency(roiResult.netInvestment)}
          </p>
          <p className="mt-1 text-[11px] text-solar-muted">
            {roiResult.taxBenefitAmount > 0
              ? `After ${formatCurrency(roiResult.taxBenefitAmount, { compact: true })} AD tax shield`
              : `After ${formatCurrency(roiResult.subsidyAmount, { compact: true })} subsidy`}
          </p>
        </div>

        <div className="rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel">
          <p className="text-[11px] uppercase tracking-wider text-solar-muted">Net Annual Benefit</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[#32554F]">
            {formatCurrency(roiResult.netAnnualBenefit)}
          </p>
          <p className="mt-1 text-[11px] text-solar-muted">
            Year-1 bill savings + tax shield
          </p>
        </div>

        <div className="rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel">
          <p className="text-[11px] uppercase tracking-wider text-solar-muted">Payback Period</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[#8C6D2E]">
            {roiResult.estimatedPaybackYears} yrs
          </p>
          <p className="mt-1 text-[11px] text-solar-muted">Break-even point</p>
        </div>

        <div className="rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel">
          <p className="text-[11px] uppercase tracking-wider text-solar-muted">25-Yr Savings</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[#5BA898]">
            {formatCurrency(roiResult.projected25YearSavings, { compact: true })}
          </p>
          <p className="mt-1 text-[11px] text-solar-muted">
            Net profit: {formatCurrency(roiResult.net25YearProfit, { compact: true })}
          </p>
        </div>

        <div className="rounded-xl border border-[#080809] bg-[#080809] p-4 text-[#FEFEFE] shadow-panel">
          <p className="text-[11px] uppercase tracking-wider text-[#B0C0B5]">25-Yr ROI</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[#5BA898]">
            {roiResult.roiPercentage}%
          </p>
          <p className="mt-1 text-[11px] text-[#B0C0B5]">
            Est. IRR ~{roiResult.irrApproxPct}%
          </p>
        </div>
      </section>

      {/* Main Split: Inputs + Detailed Ledger & Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-4">
          <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel">
            <div className="flex items-center justify-between border-b border-solar-border pb-3">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-solar-text">
                  <Calculator className="h-4 w-4 text-[#32554F]" />
                  Financial Assumptions
                </h3>
                <p className="text-[11px] text-solar-muted">{activeBuilding.name}</p>
              </div>
              <button
                type="button"
                onClick={resetRoiParams}
                className="inline-flex items-center gap-1 text-xs text-solar-muted hover:text-solar-text"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              {isBackendMode && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-medium text-solar-muted">
                        Building Category
                      </label>
                      <select
                        value={buildingType}
                        onChange={(e) => updateRoiParams({ buildingType: e.target.value })}
                        className="w-full rounded-lg border border-solar-border bg-solar-secondary px-2.5 py-2 text-xs text-solar-text focus:border-[#32554F] focus:outline-none"
                      >
                        <option value="residential">Residential (PM Surya Ghar)</option>
                        <option value="industrial">Industrial (40% WDV AD)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-solar-muted">
                        Monthly Bill (₹)
                      </label>
                      <input
                        type="number"
                        step="500"
                        min="500"
                        value={roiParams.monthlyBillInr ?? 4500}
                        onChange={handleNumberChange('monthlyBillInr')}
                        className="w-full rounded-lg border border-solar-border bg-solar-secondary px-3 py-2 font-mono text-solar-text focus:border-[#32554F] focus:bg-solar-card focus:outline-none"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-solar-border bg-solar-secondary/60 px-3 py-2.5">
                    <div>
                      <p className="flex items-center gap-1.5 font-medium text-solar-text">
                        <Radio className="h-3.5 w-3.5 text-[#5BA898]" />
                        Live PVGIS 5.3 Irradiance
                      </p>
                      <p className="text-[10px] text-solar-muted">
                        Fetch real satellite solar yield by lat/lng
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={useLiveIrradiance}
                      onChange={(e) => setUseLiveIrradiance(e.target.checked)}
                      className="h-4 w-4 accent-[#32554F]"
                    />
                  </label>
                </>
              )}

              <div>
                <label className="mb-1 block font-medium text-solar-muted">
                  System Capacity (kW)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  value={roiResult.capacityKw || roiParams.systemCapacityKw}
                  onChange={handleNumberChange('systemCapacityKw')}
                  className="w-full rounded-lg border border-solar-border bg-solar-secondary px-3 py-2 font-mono text-solar-text focus:border-[#32554F] focus:bg-solar-card focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-solar-muted">
                  Annual Electricity Consumption (kWh)
                </label>
                <input
                  type="number"
                  step="500"
                  min="0"
                  value={roiParams.annualConsumptionKwh}
                  onChange={handleNumberChange('annualConsumptionKwh')}
                  className="w-full rounded-lg border border-solar-border bg-solar-secondary px-3 py-2 font-mono text-solar-text focus:border-[#32554F] focus:bg-solar-card focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-solar-muted">
                    Grid Tariff ({settings.currency === 'INR' ? '₹' : '$'}/kWh)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={roiParams.electricityTariffUsd}
                    onChange={handleNumberChange('electricityTariffUsd')}
                    className="w-full rounded-lg border border-solar-border bg-solar-secondary px-3 py-2 font-mono text-solar-text focus:border-[#32554F] focus:bg-solar-card focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-solar-muted">
                    Install Cost ({settings.currency === 'INR' ? '₹' : '$'}/kW)
                  </label>
                  <input
                    type="number"
                    step="100"
                    min="100"
                    value={roiParams.installCostPerKwUsd}
                    onChange={handleNumberChange('installCostPerKwUsd')}
                    className="w-full rounded-lg border border-solar-border bg-solar-secondary px-3 py-2 font-mono text-solar-text focus:border-[#32554F] focus:bg-solar-card focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Calculated Breakdown Ledger */}
          <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-solar-text">
              <DollarSign className="h-4 w-4 text-[#5BA898]" />
              Calculated Financial Ledger
            </h3>
            <div className="mt-3 divide-y divide-solar-border/60 text-xs">
              <div className="flex justify-between py-2">
                <span className="text-solar-muted">Total Installation Cost</span>
                <span className="font-mono text-solar-text">
                  {formatCurrency(roiResult.totalInstallCost)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-solar-muted">PM Surya Ghar Subsidy</span>
                <span className="font-mono text-[#5BA898]">
                  − {formatCurrency(roiResult.subsidyAmount)}
                </span>
              </div>
              {roiResult.taxBenefitAmount > 0 && (
                <div className="flex justify-between py-2">
                  <span className="text-solar-muted">5-Yr WDV Tax Benefit (Sec 33)</span>
                  <span className="font-mono text-[#5BA898]">
                    − {formatCurrency(roiResult.taxBenefitAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-2">
                <span className="text-solar-muted">Net Effective Cost</span>
                <span className="font-mono font-semibold text-[#8C6D2E]">
                  {formatCurrency(roiResult.netInvestment)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-solar-muted">Annual Electricity Savings (Yr 1)</span>
                <span className="font-mono text-[#32554F]">
                  {formatCurrency(roiResult.annualElectricitySavings)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-solar-muted">
                  {roiResult.backendSynced ? 'Yr-1 Tax Depreciation Shield' : 'Yr-1 Export Credits'}
                </span>
                <span className="font-mono text-[#5BA898]">
                  {formatCurrency(roiResult.annualExportCredits)}
                </span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="font-semibold text-solar-text">Net Annual Benefit (Yr 1)</span>
                <span className="font-mono font-semibold text-[#32554F]">
                  {formatCurrency(roiResult.netAnnualBenefit)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: 4 FinTech Visualizations */}
        <div className="space-y-6 xl:col-span-8">
          <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-solar-text">
                  <Clock className="h-4 w-4 text-[#BC9C54]" />
                  Payback Period Horizon (25-Year Asset Life)
                </h3>
                <p className="text-xs text-solar-muted">
                  Break-even reached at{' '}
                  <span className="font-mono font-semibold text-[#8C6D2E]">
                    Year {roiResult.estimatedPaybackYears}
                  </span>{' '}
                  leaving{' '}
                  <span className="font-mono font-semibold text-[#32554F]">
                    {Math.max(0, 25 - roiResult.estimatedPaybackYears).toFixed(1)} years
                  </span>{' '}
                  of net-positive cash generation
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#5BA898]/40 bg-[#5BA898]/15 px-3 py-1 font-mono text-xs font-medium text-[#32554F]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {formatNumber(roiResult.yearOneGenerationKwh)} kWh/yr Yr-1 Yield
              </span>
            </div>

            <div className="mt-4">
              <div className="relative h-4 overflow-hidden rounded-full bg-solar-secondary">
                <div
                  className="h-full bg-gradient-to-r from-[#B34518] via-[#BC9C54] to-[#BC9C54] transition-all duration-500"
                  style={{ width: `${paybackProgressPct}%` }}
                />
                <div
                  className="absolute inset-y-0 bg-[#5BA898] transition-all duration-500"
                  style={{ left: `${paybackProgressPct}%`, right: 0 }}
                />
              </div>
              <div className="mt-2 flex justify-between font-mono text-[11px] text-solar-muted">
                <span className="text-[#B34518]">
                  Yr 0 (−{formatCurrency(roiResult.upfrontOutlay || roiResult.netInvestment, { compact: true })})
                </span>
                <span className="font-semibold text-[#8C6D2E]">
                  Break-Even: Yr {roiResult.estimatedPaybackYears}
                </span>
                <span className="font-semibold text-[#32554F]">
                  Yr 25 (+{formatCurrency(roiResult.net25YearProfit, { compact: true })})
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-solar-text">
                  <TrendingUp className="h-4 w-4 text-[#32554F]" />
                  25-Year Cumulative Cash Flow
                </h3>
                <p className="text-xs text-solar-muted">
                  Net cumulative balance factoring panel degradation &amp; tariff escalation
                </p>
              </div>
            </div>
            <SolarChart
              type="area"
              data={roiResult.yearlyCashFlow}
              xKey="label"
              height={260}
              zeroLine
              yFormatter={(v) => formatCurrency(v, { compact: true })}
              series={[
                { key: 'cumulativeCashFlow', label: 'Cumulative Cash Flow', color: '#5BA898' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel">
              <h3 className="text-sm font-semibold text-solar-text">
                Investment vs. Cumulative Savings
              </h3>
              <p className="mb-3 text-xs text-solar-muted">
                Milestone comparison against net CapEx
              </p>
              <SolarChart
                type="bar"
                data={investmentVsSavingsData}
                xKey="period"
                height={240}
                showLegend
                yFormatter={(v) => formatCurrency(v, { compact: true })}
                series={[
                  { key: 'Investment', label: 'Net CapEx', color: '#B34518' },
                  { key: 'Savings', label: 'Cumul. Savings', color: '#5BA898' },
                ]}
              />
            </div>

            <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel">
              <h3 className="text-sm font-semibold text-solar-text">
                Annual Energy Savings Trajectory
              </h3>
              <p className="mb-3 text-xs text-solar-muted">
                Yearly electricity bill savings &amp; tax depreciation shield
              </p>
              <SolarChart
                type="line"
                data={roiResult.yearlyCashFlow.slice(1)}
                xKey="label"
                height={240}
                showLegend
                yFormatter={(v) => formatCurrency(v, { compact: true })}
                series={[
                  { key: 'annualSavings', label: 'Bill Savings', color: '#32554F' },
                  { key: 'exportCredits', label: 'Tax / Export Benefit', color: '#BC9C54' },
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FinancialROI;
