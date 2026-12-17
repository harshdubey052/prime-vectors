import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Grid,
  Layers,
  Maximize2,
  RotateCcw,
  Sliders,
  Zap,
} from 'lucide-react';
import { useSolar } from '../context/SolarContext';
import { formatEnergy, formatNumber, formatPercent } from '../utils/formatters';

export function PanelLayout() {
  const navigate = useNavigate();
  const {
    activeBuilding,
    panelConfig,
    panelLayout,
    updatePanelConfig,
    syncLayoutToRoi,
    notify,
  } = useSolar();

  const { widthM, depthM } = activeBuilding.roof.dimensions;
  const viewBoxW = 760;
  const viewBoxH = Math.max(360, Math.round((depthM / widthM) * viewBoxW));
  const scaleX = viewBoxW / widthM;
  const scaleZ = viewBoxH / depthM;

  const toSvgX = (xM) => (xM + widthM / 2) * scaleX;
  const toSvgY = (zM) => (zM + depthM / 2) * scaleZ;

  const handleReset = () => {
    updatePanelConfig({
      panelWattageW: activeBuilding.solar.panelWattageW || 450,
      panelSpacingM: 0.25,
      orientation: 'South',
      layoutMode: 'landscape',
      minObstacleClearanceM: 1.0,
    });
    notify('Layout Reset', 'Restored optimal baseline array spacing.', 'info');
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <div className="rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel">
          <p className="text-[11px] uppercase tracking-wider text-solar-muted">Available Area</p>
          <p className="mt-1 font-mono text-lg font-semibold text-solar-text">
            {formatNumber(activeBuilding.roof.usableAreaSqm)} m²
          </p>
        </div>
        <div className="rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel">
          <p className="text-[11px] uppercase tracking-wider text-solar-muted">Panel Count</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#8C6D2E]">
            {formatNumber(panelLayout.panelCount)}
          </p>
        </div>
        <div className="rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel">
          <p className="text-[11px] uppercase tracking-wider text-solar-muted">Panel Wattage</p>
          <p className="mt-1 font-mono text-lg font-semibold text-solar-text">
            {panelConfig.panelWattageW} W
          </p>
        </div>
        <div className="rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel">
          <p className="text-[11px] uppercase tracking-wider text-solar-muted">Installed Capacity</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#5BA898]">
            {panelLayout.installedCapacityKw} kW
          </p>
        </div>
        <div className="rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel">
          <p className="text-[11px] uppercase tracking-wider text-solar-muted">Panel Efficiency</p>
          <p className="mt-1 font-mono text-lg font-semibold text-solar-text">
            {formatPercent(panelLayout.panelEfficiencyPct)}
          </p>
        </div>
        <div className="rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel">
          <p className="text-[11px] uppercase tracking-wider text-solar-muted">Est. Generation</p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#32554F]">
            {formatEnergy(panelLayout.estimatedAnnualKwh)}
          </p>
        </div>
      </section>

      {/* Main Blueprint Canvas + Configuration Sidebar */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel xl:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-solar-text">
                <Grid className="h-4 w-4 text-[#32554F]" />
                Proposed Rooftop Solar Array CAD Layout
              </h3>
              <p className="text-xs text-solar-muted">
                {activeBuilding.name} • {widthM}m × {depthM}m ({formatNumber(panelLayout.activePanelAreaSqm)} m² active PV surface)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-solar-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-[#5BA898] bg-[#32554F]" />
                Placed Panel
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-[#B34518] bg-[#B34518]/15" />
                Obstacle + Clearance
              </span>
            </div>
          </div>

          <div className="bg-tech-grid flex items-center justify-center overflow-hidden rounded-xl border border-solar-border bg-[#EDF1EE] p-4 sm:p-6">
            <svg
              viewBox={`0 0 ${viewBoxW} ${viewBoxH}`}
              className="max-h-[480px] w-full"
              role="img"
              aria-label="Rooftop solar panel layout blueprint"
            >
              {/* Roof Outer Perimeter */}
              <rect
                x={2}
                y={2}
                width={viewBoxW - 4}
                height={viewBoxH - 4}
                rx={6}
                fill="#FEFEFE"
                stroke="#080809"
                strokeWidth={2}
              />

              {/* Parapet Setback Boundary (1.2m) */}
              <rect
                x={1.2 * scaleX}
                y={1.2 * scaleZ}
                width={viewBoxW - 2.4 * scaleX}
                height={viewBoxH - 2.4 * scaleZ}
                fill="none"
                stroke="#B0C0B5"
                strokeDasharray="6 4"
                strokeWidth={1.2}
              />

              {/* Blocked Slots */}
              {panelLayout.blockedSlots.map((slot) => {
                const w = slot.widthM * scaleX;
                const h = slot.depthM * scaleZ;
                const x = toSvgX(slot.xM) - w / 2;
                const y = toSvgY(slot.zM) - h / 2;
                return (
                  <rect
                    key={slot.id}
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={1.5}
                    fill="rgba(179, 69, 24, 0.06)"
                    stroke="rgba(179, 69, 24, 0.22)"
                    strokeDasharray="2 2"
                    strokeWidth={0.8}
                  />
                );
              })}

              {/* Placed Solar Panels */}
              {panelLayout.placedPanels.map((panel) => {
                const w = panel.widthM * scaleX;
                const h = panel.depthM * scaleZ;
                const x = toSvgX(panel.xM) - w / 2;
                const y = toSvgY(panel.zM) - h / 2;
                return (
                  <g key={panel.id}>
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      rx={1.5}
                      fill="#32554F"
                      stroke="#5BA898"
                      strokeWidth={0.9}
                    />
                    <line
                      x1={x + w * 0.5}
                      y1={y}
                      x2={x + w * 0.5}
                      y2={y + h}
                      stroke="rgba(254, 254, 254, 0.22)"
                      strokeWidth={0.6}
                    />
                  </g>
                );
              })}

              {/* Obstacles & Clearance Zones */}
              {activeBuilding.roof.obstacles.map((obs) => {
                const clearance = Number(panelConfig.minObstacleClearanceM);
                const cW = (obs.widthM + clearance * 2) * scaleX;
                const cH = (obs.depthM + clearance * 2) * scaleZ;
                const oW = obs.widthM * scaleX;
                const oH = obs.depthM * scaleZ;
                const cx = toSvgX(obs.xM);
                const cy = toSvgY(obs.zM);

                return (
                  <g key={obs.id}>
                    <rect
                      x={cx - cW / 2}
                      y={cy - cH / 2}
                      width={cW}
                      height={cH}
                      rx={4}
                      fill="rgba(179, 69, 24, 0.1)"
                      stroke="rgba(179, 69, 24, 0.65)"
                      strokeDasharray="4 3"
                      strokeWidth={1.2}
                    />
                    <rect
                      x={cx - oW / 2}
                      y={cy - oH / 2}
                      width={oW}
                      height={oH}
                      rx={3}
                      fill="#080809"
                      stroke="#B34518"
                      strokeWidth={1.5}
                    />
                    <text
                      x={cx}
                      y={cy + 3}
                      textAnchor="middle"
                      fill="#FEFEFE"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {obs.type}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Configuration Controls + Optimization Summary */}
        <aside className="space-y-4 xl:col-span-4">
          <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel">
            <div className="flex items-center justify-between border-b border-solar-border pb-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-solar-text">
                <Sliders className="h-4 w-4 text-[#BC9C54]" />
                Array Configuration Controls
              </h3>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs text-solar-muted hover:text-solar-text"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <div className="mb-1.5 flex justify-between">
                  <label htmlFor="wattage-select" className="font-medium text-solar-muted">
                    Module Wattage Rating
                  </label>
                  <span className="font-mono font-semibold text-[#32554F]">
                    {panelConfig.panelWattageW} W
                  </span>
                </div>
                <select
                  id="wattage-select"
                  value={panelConfig.panelWattageW}
                  onChange={(e) => updatePanelConfig({ panelWattageW: Number(e.target.value) })}
                  className="w-full rounded-lg border border-solar-border bg-solar-secondary px-3 py-2 text-xs text-solar-text focus:border-[#32554F] focus:outline-none"
                >
                  <option value={380} className="bg-[#FEFEFE]">380 W — Standard Residential</option>
                  <option value={420} className="bg-[#FEFEFE]">420 W — High-Density Mono</option>
                  <option value={450} className="bg-[#FEFEFE]">450 W — Commercial Bifacial</option>
                  <option value={500} className="bg-[#FEFEFE]">500 W — Industrial N-Type</option>
                  <option value={550} className="bg-[#FEFEFE]">550 W — Utility Scale Module</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="orient-select" className="mb-1.5 block font-medium text-solar-muted">
                    Array Azimuth
                  </label>
                  <select
                    id="orient-select"
                    value={panelConfig.orientation}
                    onChange={(e) => updatePanelConfig({ orientation: e.target.value })}
                    className="w-full rounded-lg border border-solar-border bg-solar-secondary px-2.5 py-2 text-xs text-solar-text focus:border-[#32554F] focus:outline-none"
                  >
                    <option value="South" className="bg-[#FEFEFE]">South (100%)</option>
                    <option value="South-East" className="bg-[#FEFEFE]">South-East (96%)</option>
                    <option value="South-West" className="bg-[#FEFEFE]">South-West (96%)</option>
                    <option value="Flat" className="bg-[#FEFEFE]">Flat Ballasted (93%)</option>
                    <option value="East" className="bg-[#FEFEFE]">East (87%)</option>
                    <option value="West" className="bg-[#FEFEFE]">West (87%)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block font-medium text-solar-muted">
                    Module Framing
                  </label>
                  <div className="grid grid-cols-2 gap-1 rounded-lg border border-solar-border bg-solar-secondary p-1">
                    {['landscape', 'portrait'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updatePanelConfig({ layoutMode: mode })}
                        className={`rounded py-1 text-[11px] font-medium capitalize transition ${
                          panelConfig.layoutMode === mode
                            ? 'bg-[#080809] text-[#FEFEFE]'
                            : 'text-solar-muted hover:text-solar-text'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between">
                  <label htmlFor="spacing-range" className="font-medium text-solar-muted">
                    Inter-Panel Spacing
                  </label>
                  <span className="font-mono font-semibold text-[#5BA898]">
                    {panelConfig.panelSpacingM} m
                  </span>
                </div>
                <input
                  id="spacing-range"
                  type="range"
                  min={0.1}
                  max={1.0}
                  step={0.05}
                  value={panelConfig.panelSpacingM}
                  onChange={(e) => updatePanelConfig({ panelSpacingM: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer accent-[#5BA898]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between">
                  <label htmlFor="clearance-range" className="font-medium text-solar-muted">
                    Minimum Obstacle Clearance
                  </label>
                  <span className="font-mono font-semibold text-[#B34518]">
                    {panelConfig.minObstacleClearanceM} m
                  </span>
                </div>
                <input
                  id="clearance-range"
                  type="range"
                  min={0.5}
                  max={3.0}
                  step={0.25}
                  value={panelConfig.minObstacleClearanceM}
                  onChange={(e) =>
                    updatePanelConfig({ minObstacleClearanceM: Number(e.target.value) })
                  }
                  className="h-1.5 w-full cursor-pointer accent-[#B34518]"
                />
              </div>
            </div>
          </div>

          {/* Optimization Summary Card */}
          <div className="rounded-xl border border-[#080809] bg-[#080809] p-5 text-[#FEFEFE] shadow-panel">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#FEFEFE]">
              <CheckCircle2 className="h-4 w-4 text-[#5BA898]" />
              Optimization Summary
            </h3>
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[#B0C0B5]">
                  <Maximize2 className="h-3.5 w-3.5 text-[#5BA898]" />
                  Roof Coverage Ratio
                </span>
                <span className="font-mono font-semibold text-[#FEFEFE]">
                  {formatPercent(panelLayout.coverageRatioPct)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[#B0C0B5]">
                  <Layers className="h-3.5 w-3.5 text-[#B34518]" />
                  Excluded Obstacle Slots
                </span>
                <span className="font-mono text-[#B0C0B5]">
                  {panelLayout.blockedSlots.length} positions
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[#B0C0B5]">
                  <Compass className="h-3.5 w-3.5 text-[#BC9C54]" />
                  Orientation Factor
                </span>
                <span className="font-mono text-[#FEFEFE]">
                  {Math.round(panelLayout.orientationMultiplier * 100)}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[#B0C0B5]">
                  <Zap className="h-3.5 w-3.5 text-[#5BA898]" />
                  Est. CO₂ Offset
                </span>
                <span className="font-mono font-semibold text-[#5BA898]">
                  {panelLayout.co2OffsetTonsYr} t/yr
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={syncLayoutToRoi}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#5BA898] px-4 py-2.5 text-xs font-semibold text-[#080809] transition hover:bg-[#6fb8a9]"
              >
                Apply {panelLayout.installedCapacityKw} kW to ROI Model
              </button>
              <button
                type="button"
                onClick={() => navigate('/financial-roi')}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#B0C0B5]/30 bg-white/5 px-4 py-2 text-xs font-medium text-[#FEFEFE] transition hover:bg-white/10"
              >
                Proceed to Financial ROI
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default PanelLayout;
