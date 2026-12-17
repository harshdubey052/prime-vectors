import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowRight,
  Compass,
  Eye,
  ImagePlus,
  Layers,
  Loader2,
  Maximize,
  Radar,
  Ruler,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useSolar } from '../context/SolarContext';
import SearchBar from '../components/SearchBar';
import SatelliteMap from '../components/SatelliteMap';
import BuildingCard from '../components/BuildingCard';
import { formatCoords, formatNumber, formatPercent } from '../utils/formatters';

export function SatelliteAnalysis() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const {
    buildings,
    activeBuilding,
    selectBuilding,
    runBuildingAnalysis,
    analysisStatus,
    geminiLoading,
    activeGeminiInsight,
    runGeminiVisionAnalysis,
    backendHealth,
    settings,
    notify,
  } = useSolar();

  const [showBoundary, setShowBoundary] = useState(true);
  const [showObstacles, setShowObstacles] = useState(true);
  const [showMeasurements, setShowMeasurements] = useState(true);
  const [layerMode, setLayerMode] = useState(undefined);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('Unsupported Image', 'Please upload a JPEG, PNG, or WEBP rooftop photo.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      await runGeminiVisionAnalysis({ file, base64, mimeType: file.type });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const obstacleCoveragePct = Number(
    ((activeBuilding.roof.obstacleAreaSqm / activeBuilding.roof.totalAreaSqm) * 100).toFixed(1)
  );

  return (
    <div className="space-y-5">
      {/* Top Geospatial Workspace Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-solar-border bg-solar-card p-4 shadow-panel lg:flex-row lg:items-center">
        <div className="w-full lg:max-w-xl">
          <SearchBar placeholder="Search street address, facility name, or city for rooftop segmentation..." />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBoundary((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              showBoundary
                ? 'border-[#BC9C54] bg-[#BC9C54]/15 text-[#7A6128]'
                : 'border-solar-border bg-solar-secondary text-solar-muted'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Boundary
          </button>
          <button
            type="button"
            onClick={() => setShowObstacles((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              showObstacles
                ? 'border-[#B34518]/50 bg-[#B34518]/10 text-[#B34518]'
                : 'border-solar-border bg-solar-secondary text-solar-muted'
            }`}
          >
            <AlertOctagon className="h-3.5 w-3.5" />
            Obstacles
          </button>
          <button
            type="button"
            onClick={() => setShowMeasurements((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              showMeasurements
                ? 'border-[#5BA898] bg-[#5BA898]/15 text-[#32554F]'
                : 'border-solar-border bg-solar-secondary text-solar-muted'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" />
            Measurements
          </button>
        </div>
      </div>

      {/* Main Map + Right Side Analysis Panel */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <SatelliteMap
            building={activeBuilding}
            height={540}
            showBoundary={showBoundary}
            showObstacles={showObstacles}
            showMeasurements={showMeasurements}
            layerMode={layerMode}
            onLayerChange={setLayerMode}
            isAnalyzing={analysisStatus === 'analyzing'}
            onAnalyze={() => runBuildingAnalysis(activeBuilding.name)}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {buildings.slice(0, 4).map((b) => (
              <BuildingCard
                key={b.id}
                building={b}
                isActive={b.id === activeBuilding.id}
                onSelect={selectBuilding}
              />
            ))}
          </div>
        </div>

        {/* Right Side Analysis Panel */}
        <aside className="space-y-4 xl:col-span-4">
          <div className="rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel">
            <div className="flex items-center justify-between border-b border-solar-border pb-3.5">
              <div>
                <h3 className="text-sm font-semibold text-solar-text">
                  Rooftop Telemetry Readout
                </h3>
                <p className="font-mono text-[11px] text-solar-muted">
                  {formatCoords(activeBuilding.coordinates.lat, activeBuilding.coordinates.lng)}
                </p>
              </div>
              <Radar className="h-5 w-5 text-[#5BA898]" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-solar-border bg-solar-secondary/70 p-3">
                <p className="flex items-center gap-1.5 text-[11px] text-solar-muted">
                  <Maximize className="h-3 w-3 text-[#5BA898]" />
                  Total Roof Area
                </p>
                <p className="mt-1 font-mono text-lg font-semibold text-solar-text">
                  {formatNumber(activeBuilding.roof.totalAreaSqm)} m²
                </p>
              </div>
              <div className="rounded-lg border border-solar-border bg-solar-secondary/70 p-3">
                <p className="flex items-center gap-1.5 text-[11px] text-solar-muted">
                  <Layers className="h-3 w-3 text-[#BC9C54]" />
                  Usable Roof Area
                </p>
                <p className="mt-1 font-mono text-lg font-semibold text-[#32554F]">
                  {formatNumber(activeBuilding.roof.usableAreaSqm)} m²
                </p>
              </div>
              <div className="rounded-lg border border-solar-border bg-solar-secondary/70 p-3">
                <p className="text-[11px] text-solar-muted">Obstacle Coverage</p>
                <p className="mt-1 font-mono text-base font-semibold text-[#B34518]">
                  {formatPercent(obstacleCoveragePct)}
                </p>
                <p className="text-[10px] text-solar-muted">
                  {formatNumber(activeBuilding.roof.obstacleAreaSqm)} m² excluded
                </p>
              </div>
              <div className="rounded-lg border border-solar-border bg-solar-secondary/70 p-3">
                <p className="text-[11px] text-solar-muted">Shadow Percentage</p>
                <p className="mt-1 font-mono text-base font-semibold text-[#8C6D2E]">
                  {formatPercent(activeBuilding.roof.shadowCoveragePct)}
                </p>
                <p className="text-[10px] text-solar-muted">Annual mean shading</p>
              </div>
            </div>

            <div className="mt-4 divide-y divide-solar-border/60 rounded-lg border border-solar-border bg-solar-secondary/40 px-3.5">
              <div className="flex items-center justify-between py-2.5 text-xs">
                <span className="flex items-center gap-2 text-solar-muted">
                  <Compass className="h-3.5 w-3.5 text-[#5BA898]" />
                  Roof Orientation
                </span>
                <span className="font-mono text-solar-text">
                  {activeBuilding.roof.orientation}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-xs">
                <span className="flex items-center gap-2 text-solar-muted">
                  <Sun className="h-3.5 w-3.5 text-[#BC9C54]" />
                  Sunlight Exposure
                </span>
                <span className="font-mono text-solar-text">
                  {formatNumber(activeBuilding.roof.sunlightHoursPerYear)} hrs/yr
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-xs">
                <span className="text-solar-muted">Solar Irradiance</span>
                <span className="font-mono font-semibold text-[#32554F]">
                  {formatNumber(activeBuilding.roof.irradianceKwhSqmYr)} kWh/m²/yr
                </span>
              </div>
            </div>

            <div className="mt-5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-solar-muted">
                Detected Rooftop Obstacles ({activeBuilding.roof.obstacles.length})
              </h4>
              <div className="mt-2.5 space-y-2">
                {activeBuilding.roof.obstacles.map((obs) => (
                  <div
                    key={obs.id}
                    className="flex items-center justify-between rounded-lg border border-solar-border/70 bg-solar-secondary/60 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-medium text-solar-text">{obs.label}</p>
                      <p className="text-[10px] text-solar-muted">
                        Type: {obs.type} • Height: {obs.heightM}m
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-medium text-[#B34518]">
                      {obs.widthM}×{obs.depthM}m
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[#080809] bg-[#080809] p-4 text-[#FEFEFE]">
              <div className="flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold text-[#FEFEFE]">
                  <Sparkles className="h-3.5 w-3.5 text-[#BC9C54]" />
                  Google AI Studio Vision
                </h4>
                <span className="rounded-full bg-[#5BA898]/20 px-2 py-0.5 font-mono text-[10px] text-[#5BA898]">
                  {backendHealth?.vision_ready
                    ? 'Render Vision Ready'
                    : settings.geminiApiKey
                      ? 'Key Active'
                      : 'Fallback'}
                </span>
              </div>

              {activeGeminiInsight ? (
                <div className="mt-2.5 space-y-1.5 text-[11px] text-[#B0C0B5]">
                  <p className="text-[#FEFEFE]">{activeGeminiInsight.summary}</p>
                  <p className="font-mono text-[10px] text-[#5BA898]">
                    Usable: {activeGeminiInsight.usable_percent}% • Shadow: {activeGeminiInsight.shadow_risk} • Tilt: {activeGeminiInsight.recommended_tilt_deg}°
                  </p>
                  <p className="text-[10px] text-[#B0C0B5]/80">
                    Obstacles: {activeGeminiInsight.obstacles.join(', ')} ({activeGeminiInsight.model})
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-[#B0C0B5]">
                  Run Gemini AI assessment on this rooftop or upload an aerial screenshot for obstacle &amp; shading detection.
                </p>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={geminiLoading}
                  onClick={() => runGeminiVisionAnalysis()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#5BA898] px-2.5 py-2 text-[11px] font-semibold text-[#080809] transition hover:bg-[#6fb8a9] disabled:opacity-60"
                >
                  {geminiLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Analyze w/ AI
                </button>
                <button
                  type="button"
                  disabled={geminiLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#B0C0B5]/30 bg-white/5 px-2.5 py-2 text-[11px] font-medium text-[#FEFEFE] transition hover:bg-white/10 disabled:opacity-60"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[#BC9C54]" />
                  Upload Roof
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => navigate('/roof-3d')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#080809] px-4 py-2.5 text-xs font-semibold text-[#FEFEFE] transition hover:bg-[#32554F]"
              >
                <Eye className="h-3.5 w-3.5 text-[#5BA898]" />
                Open 3D Roof Model
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/panel-layout')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-solar-border bg-solar-secondary px-4 py-2 text-xs font-medium text-solar-text transition hover:border-[#32554F]"
              >
                Configure Solar Panel Layout
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default SatelliteAnalysis;
