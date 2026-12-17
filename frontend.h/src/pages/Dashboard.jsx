import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Box,
  Clock,
  Compass,
  Eye,
  Grid,
  Layers,
  Maximize,
  SlidersHorizontal,
  Sun,
  Zap,
} from 'lucide-react';
import { useSolar } from '../context/SolarContext';
import StatCard from '../components/StatCard';
import SearchBar from '../components/SearchBar';
import SatelliteMap from '../components/SatelliteMap';
import SolarChart from '../components/SolarChart';
import ROISummary from '../components/ROISummary';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import { formatEnergy, formatNumber, formatPercent } from '../utils/formatters';

export function Dashboard() {
  const navigate = useNavigate();
  const {
    buildings,
    activeBuilding,
    analysisStatus,
    errorMessage,
    clearError,
    selectBuilding,
    runBuildingAnalysis,
    roiResult,
    panelLayout,
    notify,
  } = useSolar();

  const handleAnalyzeActive = async () => {
    await runBuildingAnalysis(activeBuilding.name);
  };

  const handleViewReport = (buildingId) => {
    selectBuilding(buildingId);
    navigate('/reports');
  };

  if (errorMessage) {
    return (
      <ErrorState
        message={errorMessage}
        onRetry={() => {
          clearError();
          handleAnalyzeActive();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header & Search */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-solar-border bg-gradient-to-r from-[#FEFEFE] via-[#FEFEFE] to-[#EDF1EE] p-5 shadow-panel sm:p-6 lg:flex-row lg:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#5BA898]/40 bg-[#5BA898]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#32554F]">
            <span>{activeBuilding.category}</span>
            <span>•</span>
            <span>{activeBuilding.city}</span>
          </div>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-solar-text sm:text-2xl">
            Solar Intelligence Overview
          </h2>
          <p className="mt-1 text-xs text-solar-muted sm:text-sm">
            Analyze rooftop potential. Optimize solar generation. Maximize financial returns.
          </p>
        </div>

        <div className="w-full lg:max-w-lg">
          <SearchBar />
        </div>
      </div>

      {analysisStatus === 'analyzing' && (
        <LoadingState
          compact
          title={`Running rooftop potential analysis for "${activeBuilding.name}"...`}
        />
      )}

      {/* Four Primary KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Rooftop Area"
          value={formatNumber(activeBuilding.roof.totalAreaSqm)}
          unit="m²"
          description={`${activeBuilding.roof.dimensions.widthM}m × ${activeBuilding.roof.dimensions.depthM}m structural footprint`}
          icon={Maximize}
          trend={`${activeBuilding.roof.obstacles.length} obstacles`}
          trendPositive={true}
          accent="blue"
        />
        <StatCard
          title="Usable Rooftop Area"
          value={formatNumber(activeBuilding.roof.usableAreaSqm)}
          unit="m²"
          description={`${formatPercent(activeBuilding.roof.utilizationPct)} net deployable surface`}
          icon={Layers}
          trend={`${activeBuilding.roof.shadowCoveragePct}% shade`}
          trendPositive={activeBuilding.roof.shadowCoveragePct < 10}
          accent="amber"
        />
        <StatCard
          title="Estimated Solar Capacity"
          value={formatNumber(activeBuilding.solar.recommendedCapacityKw, 1)}
          unit="kW"
          description={`${formatNumber(activeBuilding.solar.estimatedPanelCount)} panels @ ${activeBuilding.solar.panelWattageW}W`}
          icon={Zap}
          trend={`${activeBuilding.solar.specificYieldKwhPerKw} kWh/kWp`}
          trendPositive={true}
          accent="success"
        />
        <StatCard
          title="Estimated Payback Period"
          value={roiResult.estimatedPaybackYears}
          unit="years"
          description={`Est. ${roiResult.roiPercentage}% 25-yr ROI (illustrative)`}
          icon={Clock}
          trend={`${roiResult.irrApproxPct}% est. IRR`}
          trendPositive={roiResult.estimatedPaybackYears <= 8}
          accent="warning"
        />
      </section>

      {/* Middle Split: Satellite Preview + Solar Potential Summary */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Satellite Rooftop Preview */}
        <div className="rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel xl:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-solar-text">
                Satellite Rooftop Preview
              </h3>
              <p className="text-xs text-solar-muted">
                {activeBuilding.address}, {activeBuilding.city}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/satellite')}
              className="inline-flex items-center gap-1 rounded-lg border border-solar-border bg-solar-secondary px-2.5 py-1.5 text-xs font-medium text-[#32554F] transition hover:border-[#32554F]/50"
            >
              Full GIS Workspace
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <SatelliteMap
            building={activeBuilding}
            height={360}
            compact
            onAnalyze={handleAnalyzeActive}
            isAnalyzing={analysisStatus === 'analyzing'}
          />
        </div>

        {/* Right: Solar Potential Summary */}
        <div className="flex flex-col justify-between rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel xl:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-solar-text">
                  Solar Potential Summary
                </h3>
                <p className="text-xs text-solar-muted">
                  Irradiance &amp; array capacity breakdown (demo estimates)
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#BC9C54]/35 bg-[#BC9C54]/15">
                <Sun className="h-4 w-4 text-[#8C6D2E]" />
              </div>
            </div>

            {/* Progress / Utilization Metrics */}
            <div className="mt-5 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-solar-muted">Roof Utilization Percentage</span>
                  <span className="font-mono font-semibold text-[#32554F]">
                    {formatPercent(activeBuilding.roof.utilizationPct)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-solar-secondary">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#32554F] to-[#5BA898] transition-all duration-500"
                    style={{ width: `${activeBuilding.roof.utilizationPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-solar-muted">Average Shadow Coverage</span>
                  <span className="font-mono font-semibold text-[#B34518]">
                    {formatPercent(activeBuilding.roof.shadowCoveragePct)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-solar-secondary">
                  <div
                    className="h-full rounded-full bg-[#BC9C54] transition-all duration-500"
                    style={{ width: `${Math.min(100, activeBuilding.roof.shadowCoveragePct * 3)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Key Engineering Figures */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-solar-border bg-solar-secondary/70 p-3.5">
                <p className="text-[11px] text-solar-muted">Estimated Panel Count</p>
                <p className="mt-1 font-mono text-xl font-semibold text-solar-text">
                  {formatNumber(panelLayout.panelCount)}
                </p>
                <p className="mt-0.5 text-[10px] text-solar-muted">
                  {panelLayout.installedCapacityKw} kW optimized grid
                </p>
              </div>
              <div className="rounded-xl border border-solar-border bg-solar-secondary/70 p-3.5">
                <p className="text-[11px] text-solar-muted">Est. Annual Generation</p>
                <p className="mt-1 font-mono text-xl font-semibold text-[#32554F]">
                  {formatEnergy(activeBuilding.solar.estimatedAnnualKwh)}
                </p>
                <p className="mt-0.5 text-[10px] text-solar-muted">
                  ~{activeBuilding.solar.co2OffsetTonsYr} t CO₂ offset/yr
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg border border-solar-border bg-solar-secondary/50 px-3.5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-2 text-solar-muted">
                <Compass className="h-3.5 w-3.5 text-[#5BA898]" />
                Azimuth &amp; Tilt
              </span>
              <span className="font-mono font-medium text-solar-text">
                {activeBuilding.roof.orientation} • {activeBuilding.roof.tiltDeg}°
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-solar-border/70 pt-4">
            <button
              type="button"
              onClick={() => navigate('/roof-3d')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-solar-border bg-solar-secondary px-3 py-2 text-xs font-medium text-solar-text transition hover:border-[#32554F]"
            >
              <Box className="h-3.5 w-3.5 text-[#BC9C54]" />
              Inspect 3D Model
            </button>
            <button
              type="button"
              onClick={() => navigate('/panel-layout')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#080809] px-3 py-2 text-xs font-medium text-[#FEFEFE] transition hover:bg-[#32554F]"
            >
              <Grid className="h-3.5 w-3.5 text-[#5BA898]" />
              Configure Array
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Charts: Monthly Generation + Financial Overview */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-solar-text">
                Monthly Solar Energy Generation
              </h3>
              <p className="text-xs text-solar-muted">
                January – December forecast vs. facility demand (kWh, demo profile)
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/energy-analytics')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#32554F] hover:text-[#B34518]"
            >
              Detailed Analytics
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <SolarChart
            type="bar"
            data={activeBuilding.solar.monthlyGeneration}
            xKey="month"
            height={290}
            showLegend
            yFormatter={(v) => `${formatNumber(Math.round(v / 1000))}k`}
            series={[
              { key: 'kwh', label: 'Solar Generation (kWh)', color: '#5BA898' },
              { key: 'consumptionKwh', label: 'Building Load (kWh)', color: '#32554F' },
            ]}
          />
        </div>

        <div className="xl:col-span-5">
          <ROISummary
            roi={roiResult}
            onOpenFinancials={() => navigate('/financial-roi')}
          />
        </div>
      </section>

      {/* Recent Analyses Table */}
      <section className="rounded-xl border border-solar-border bg-solar-card shadow-panel">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-solar-border px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-solar-text">Recent Building Analyses</h3>
            <p className="text-xs text-solar-muted">
              Select a site to load its rooftop model or open its PDF/print report
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              notify('Dataset Refreshed', `Showing ${buildings.length} analyzed properties.`, 'info')
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-solar-border bg-solar-secondary px-3 py-1.5 text-xs font-medium text-solar-muted transition hover:text-solar-text"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {buildings.length} Properties
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-solar-border bg-solar-secondary/70 text-[11px] uppercase tracking-wider text-solar-muted">
                <th className="px-5 py-3 font-medium">Building Name</th>
                <th className="px-5 py-3 font-medium">Location</th>
                <th className="px-5 py-3 font-medium">Rooftop Area</th>
                <th className="px-5 py-3 font-medium">Solar Capacity</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-solar-border/60">
              {buildings.map((b) => {
                const isSelected = b.id === activeBuilding.id;
                return (
                  <tr
                    key={b.id}
                    onClick={() => selectBuilding(b.id)}
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-[#5BA898]/10' : 'hover:bg-solar-secondary/50'
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isSelected ? 'bg-[#32554F]' : 'bg-[#B0C0B5]'
                          }`}
                        />
                        <div>
                          <p className="font-medium text-solar-text">{b.name}</p>
                          <p className="text-[11px] text-solar-muted">{b.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-solar-muted">{b.city}</td>
                    <td className="px-5 py-3.5 font-mono text-solar-text tabular-nums">
                      {formatNumber(b.roof.totalAreaSqm)} m²
                    </td>
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#32554F] tabular-nums">
                      {b.solar.recommendedCapacityKw} kW
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          b.analysisStatus === 'Verified'
                            ? 'bg-[#5BA898]/15 text-[#32554F]'
                            : b.analysisStatus === 'Reviewing'
                              ? 'bg-[#BC9C54]/20 text-[#7A6128]'
                              : 'bg-[#32554F]/10 text-[#32554F]'
                        }`}
                      >
                        {b.analysisStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewReport(b.id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-solar-border bg-solar-secondary px-2.5 py-1.5 text-xs font-medium text-solar-text transition hover:border-[#32554F] hover:bg-[#080809] hover:text-[#FEFEFE]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Report
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
