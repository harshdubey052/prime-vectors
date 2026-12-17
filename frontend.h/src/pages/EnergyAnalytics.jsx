import React from 'react';
import { Activity, Flame, Leaf, Sun, Zap } from 'lucide-react';
import { useSolar } from '../context/SolarContext';
import StatCard from '../components/StatCard';
import SolarChart from '../components/SolarChart';
import { formatEnergy, formatNumber, formatPercent } from '../utils/formatters';

export function EnergyAnalytics() {
  const { activeBuilding, buildings, selectBuilding } = useSolar();
  const { solar } = activeBuilding;

  const avgDailyKwh = Math.round(solar.estimatedAnnualKwh / 365);
  const peakDailyKw = Math.max(...solar.dailyGenerationProfile.map((d) => d.kwProduction));
  const avgMonthlyKwh = Math.round(solar.estimatedAnnualKwh / 12);
  const totalAnnualConsumption = solar.monthlyGeneration.reduce(
    (acc, m) => acc + m.consumptionKwh,
    0
  );
  const solarOffsetPct = Math.min(
    100,
    Number(((solar.estimatedAnnualKwh / totalAnnualConsumption) * 100).toFixed(1))
  );
  const equivalentTrees = Math.round(solar.co2OffsetTonsYr * 45);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#5BA898]/40 bg-[#5BA898]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#32554F]">
            Demo Telemetry Profile • Realistic Sample Dataset
          </div>
          <h2 className="mt-2 text-lg font-semibold text-solar-text">
            Energy Generation &amp; Grid Offset Analytics
          </h2>
          <p className="text-xs text-solar-muted">
            Simulated production curves for {activeBuilding.name} ({activeBuilding.city})
          </p>
        </div>

        <select
          aria-label="Select property for analytics"
          value={activeBuilding.id}
          onChange={(e) => selectBuilding(e.target.value)}
          className="rounded-lg border border-solar-border bg-solar-secondary px-3.5 py-2 text-xs font-medium text-solar-text focus:border-[#32554F] focus:outline-none"
        >
          {buildings.map((b) => (
            <option key={b.id} value={b.id} className="bg-[#FEFEFE]">
              {b.name} — {b.solar.recommendedCapacityKw} kW
            </option>
          ))}
        </select>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Daily Production"
          value={formatNumber(avgDailyKwh)}
          unit="kWh/day"
          description={`Peak solar output: ${peakDailyKw} kW`}
          icon={Sun}
          trend="13h daylight"
          accent="amber"
        />
        <StatCard
          title="Monthly Average"
          value={formatEnergy(avgMonthlyKwh)}
          description="Mean monthly generation"
          icon={Activity}
          trend={`${solarOffsetPct}% offset`}
          accent="blue"
        />
        <StatCard
          title="Annual Generation"
          value={formatEnergy(solar.estimatedAnnualKwh)}
          description={`Specific yield: ${solar.specificYieldKwhPerKw} kWh/kWp`}
          icon={Zap}
          trend="Demo forecast"
          accent="success"
        />
        <StatCard
          title="Solar Efficiency"
          value={formatPercent(solar.panelEfficiencyPct)}
          description={`System PR: ${(solar.performanceRatio * 100).toFixed(0)}%`}
          icon={Flame}
          trend="Monocrystalline"
          accent="amber"
        />
        <StatCard
          title="CO₂ Reduction"
          value={solar.co2OffsetTonsYr}
          unit="t/yr"
          description={`~${formatNumber(equivalentTrees)} trees planted equiv.`}
          icon={Leaf}
          trend="Carbon offset"
          accent="success"
        />
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel xl:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-solar-text">
                Monthly Solar Generation (Demo)
              </h3>
              <p className="text-xs text-solar-muted">
                Seasonal irradiance curve across 12 months (kWh)
              </p>
            </div>
          </div>
          <SolarChart
            type="bar"
            data={solar.monthlyGeneration}
            xKey="month"
            height={280}
            yFormatter={(v) => `${formatNumber(Math.round(v / 1000))}k`}
            series={[{ key: 'kwh', label: 'Generated (kWh)', color: '#5BA898' }]}
          />
        </div>

        <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel xl:col-span-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-solar-text">
                Intraday Generation Profile (Demo)
              </h3>
              <p className="text-xs text-solar-muted">
                Clear-sky hourly power curve from 06:00 to 18:00 (kW)
              </p>
            </div>
          </div>
          <SolarChart
            type="line"
            data={solar.dailyGenerationProfile}
            xKey="hour"
            height={280}
            showLegend
            yFormatter={(v) => `${v} kW`}
            series={[
              { key: 'kwProduction', label: 'Solar Output (kW)', color: '#BC9C54' },
              { key: 'kwConsumption', label: 'Facility Load (kW)', color: '#32554F' },
            ]}
          />
        </div>

        <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel xl:col-span-12">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-solar-text">
                Annual Energy Consumption vs. Solar Production (Demo)
              </h3>
              <p className="text-xs text-solar-muted">
                Monthly net-metering balance — Solar offsets {solarOffsetPct}% of facility load
              </p>
            </div>
            <span className="rounded-lg border border-[#32554F]/30 bg-[#5BA898]/15 px-3 py-1 font-mono text-xs font-medium text-[#32554F]">
              {formatEnergy(solar.estimatedAnnualKwh)} Produced / {formatEnergy(totalAnnualConsumption)} Consumed
            </span>
          </div>
          <SolarChart
            type="area"
            data={solar.monthlyGeneration}
            xKey="month"
            height={300}
            showLegend
            yFormatter={(v) => `${formatNumber(Math.round(v / 1000))}k`}
            series={[
              { key: 'consumptionKwh', label: 'Facility Consumption (kWh)', color: '#B34518' },
              { key: 'kwh', label: 'Solar Production (kWh)', color: '#5BA898' },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

export default EnergyAnalytics;
