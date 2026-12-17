import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SAMPLE_BUILDINGS } from '../data/mockData';
import {
  DEFAULT_API_BASE_URL,
  analyzeBuilding,
  analyzeRoofWithBackend,
  calculateBackendROI,
  checkBackendHealth,
  downloadBackendCsv,
  fetchBackendLocations,
} from '../services/api';
import { analyzeRooftopWithGemini, getConfiguredGeminiKey } from '../services/gemini';
import { calculateFinancialROI, calculatePanelLayout } from '../utils/calculations';
import { setActiveCurrency } from '../utils/formatters';

const SolarContext = createContext(null);

export function SolarProvider({ children }) {
  const [buildings, setBuildings] = useState(SAMPLE_BUILDINGS);
  const [activeBuildingId, setActiveBuildingId] = useState(SAMPLE_BUILDINGS[0].id);
  const [analysisStatus, setAnalysisStatus] = useState('ready');
  const [errorMessage, setErrorMessage] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [notifications, setNotifications] = useState([
    {
      id: 'notif-1',
      title: 'Connecting to Render Backend',
      detail: `Syncing Jaipur solar telemetry from ${DEFAULT_API_BASE_URL}`,
      time: 'Just now',
      read: false,
    },
  ]);

  const [settings, setSettings] = useState({
    apiBaseUrl: DEFAULT_API_BASE_URL,
    useMockData: import.meta.env.VITE_USE_MOCK_DATA === 'true',
    geminiApiKey: getConfiguredGeminiKey() || '',
    defaultPanelWattage: 550,
    currency: import.meta.env.VITE_USE_MOCK_DATA === 'true' ? 'USD' : 'INR',
    highPrecisionTelemetry: true,
    autoSyncRoiCapacity: false,
  });

  // Sync formatter currency whenever settings.currency changes
  useEffect(() => {
    setActiveCurrency(settings.currency);
  }, [settings.currency]);

  const [backendHealth, setBackendHealth] = useState(null); // null | { ok, service, vision_ready, model, locations_count }
  const [useLiveIrradiance, setUseLiveIrradiance] = useState(false);
  const [backendRoiMap, setBackendRoiMap] = useState({});
  const [roiSyncing, setRoiSyncing] = useState(false);
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiInsights, setGeminiInsights] = useState({});

  const activeBuilding = useMemo(
    () => buildings.find((b) => b.id === activeBuildingId) || buildings[0],
    [buildings, activeBuildingId]
  );

  // Financial parameters tied to active building
  const [roiOverrides, setRoiOverrides] = useState({});
  const roiParams = useMemo(() => {
    const defaults = activeBuilding.financialDefaults;
    const overrides = roiOverrides[activeBuilding.id] || {};
    return {
      ...defaults,
      specificYieldKwhPerKw: activeBuilding.solar.specificYieldKwhPerKw,
      ...overrides,
    };
  }, [activeBuilding, roiOverrides]);

  const localRoiFallback = useMemo(() => calculateFinancialROI(roiParams), [roiParams]);

  const roiResult = useMemo(() => {
    if (!settings.useMockData && backendRoiMap[activeBuilding.id]) {
      return backendRoiMap[activeBuilding.id];
    }
    return localRoiFallback;
  }, [settings.useMockData, backendRoiMap, activeBuilding.id, localRoiFallback]);

  // Panel layout configuration tied to active building
  const [panelOverrides, setPanelOverrides] = useState({});
  const panelConfig = useMemo(() => {
    const overrides = panelOverrides[activeBuilding.id] || {};
    return {
      panelWattageW: activeBuilding.solar.panelWattageW || 550,
      panelSpacingM: 0.25,
      orientation: 'South',
      layoutMode: 'landscape',
      minObstacleClearanceM: 1.0,
      ...overrides,
    };
  }, [activeBuilding, panelOverrides]);

  const panelLayout = useMemo(
    () =>
      calculatePanelLayout({
        roofWidthM: activeBuilding.roof.dimensions.widthM,
        roofDepthM: activeBuilding.roof.dimensions.depthM,
        obstacles: activeBuilding.roof.obstacles,
        specificYieldKwhPerKw: activeBuilding.solar.specificYieldKwhPerKw,
        panelEfficiencyPct: activeBuilding.solar.panelEfficiencyPct,
        ...panelConfig,
      }),
    [activeBuilding, panelConfig]
  );

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (title, message, type = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, type }]);
      setNotifications((prev) => [
        { id, title, detail: message, time: 'Just now', read: false },
        ...prev.slice(0, 9),
      ]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  // Connect to live Render backend on startup or when apiBaseUrl / useMockData changes
  useEffect(() => {
    if (settings.useMockData) {
      setBackendHealth(null);
      setBuildings(SAMPLE_BUILDINGS);
      setActiveBuildingId(SAMPLE_BUILDINGS[0].id);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const [health, demo] = await Promise.all([
          checkBackendHealth(settings.apiBaseUrl),
          fetchBackendLocations(settings.apiBaseUrl),
        ]);
        if (cancelled) return;
        setBackendHealth({ ok: true, ...health });
        if (demo.buildings.length > 0) {
          setBuildings(demo.buildings);
          setActiveBuildingId(demo.buildings[0].id);
        }
        notify(
          'Render Backend Connected',
          `${health.service} (${demo.buildings.length} Jaipur sites loaded • Vision ${health.vision_ready ? 'Ready' : 'Fallback'})`,
          'success'
        );
      } catch (err) {
        if (cancelled) return;
        setBackendHealth({
          ok: false,
          error: err?.message || 'Unable to reach Render backend.',
        });
        notify(
          'Backend Unavailable',
          'Using local fallback until Render backend responds.',
          'warning'
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [settings.apiBaseUrl, settings.useMockData, notify]);

  // Sync ROI calculation with Render POST /api/calculate-roi whenever active site or assumptions change
  useEffect(() => {
    if (settings.useMockData || backendHealth?.ok === false) return undefined;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setRoiSyncing(true);
      try {
        const monthlyBillInr =
          Number(roiParams.monthlyBillInr) ||
          Math.max(
            500,
            Math.round(
              ((Number(roiParams.annualConsumptionKwh) || 12000) *
                (Number(roiParams.electricityTariffUsd) || 8.0)) /
                12
            )
          );

        const remoteRoi = await calculateBackendROI(
          {
            area_sqm: activeBuilding.roof.totalAreaSqm,
            usable_percent: activeBuilding.roof.utilizationPct,
            building_type: roiParams.buildingType || activeBuilding.buildingType || 'residential',
            monthly_bill_inr: monthlyBillInr,
            lat: activeBuilding.coordinates.lat,
            lng: activeBuilding.coordinates.lng,
            tax_rate: roiParams.taxRate ?? 0.25,
            put_to_use_180_days: roiParams.putToUse180Days ?? true,
            use_live_irradiance: useLiveIrradiance,
          },
          settings.apiBaseUrl
        );

        if (cancelled) return;
        setBackendRoiMap((prev) => ({
          ...prev,
          [activeBuilding.id]: remoteRoi,
        }));
      } catch {
        // Keep local fallback seamlessly if transient error occurs
      } finally {
        if (!cancelled) setRoiSyncing(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    settings.useMockData,
    settings.apiBaseUrl,
    backendHealth?.ok,
    activeBuilding.id,
    activeBuilding.roof.totalAreaSqm,
    activeBuilding.roof.utilizationPct,
    activeBuilding.buildingType,
    activeBuilding.coordinates.lat,
    activeBuilding.coordinates.lng,
    roiParams.monthlyBillInr,
    roiParams.annualConsumptionKwh,
    roiParams.electricityTariffUsd,
    roiParams.buildingType,
    roiParams.taxRate,
    roiParams.putToUse180Days,
    useLiveIrradiance,
  ]);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const selectBuilding = useCallback(
    (buildingId) => {
      const target = buildings.find((b) => b.id === buildingId);
      if (target) {
        setActiveBuildingId(target.id);
        setErrorMessage(null);
        setAnalysisStatus('ready');
        notify('Workspace Switched', `Loaded rooftop telemetry for ${target.name}`, 'success');
      }
    },
    [buildings, notify]
  );

  const runBuildingAnalysis = useCallback(
    async (query) => {
      if (!query || !query.trim()) {
        notify('Search Required', 'Enter a building name, street address, or city.', 'warning');
        return null;
      }
      setAnalysisStatus('analyzing');
      setErrorMessage(null);
      try {
        const res = await analyzeBuilding(query.trim(), buildings);
        const analyzed = res.building;
        setBuildings((prev) => {
          const exists = prev.some((b) => b.id === analyzed.id);
          return exists
            ? prev.map((b) => (b.id === analyzed.id ? analyzed : b))
            : [analyzed, ...prev];
        });
        setActiveBuildingId(analyzed.id);
        setAnalysisStatus('ready');
        notify(
          'Rooftop Analysis Complete',
          `${analyzed.name} (${analyzed.roof.usableAreaSqm} m² usable, ${analyzed.solar.recommendedCapacityKw} kW)`,
          'success'
        );
        return analyzed;
      } catch (err) {
        const msg = err?.message || 'Unable to analyze building rooftop.';
        setErrorMessage(msg);
        setAnalysisStatus('error');
        notify('Analysis Failed', msg, 'error');
        return null;
      }
    },
    [buildings, notify]
  );

  const updateRoiParams = useCallback(
    (patch) => {
      setRoiOverrides((prev) => ({
        ...prev,
        [activeBuilding.id]: {
          ...(prev[activeBuilding.id] || {}),
          ...patch,
        },
      }));
    },
    [activeBuilding.id]
  );

  const resetRoiParams = useCallback(() => {
    setRoiOverrides((prev) => {
      const next = { ...prev };
      delete next[activeBuilding.id];
      return next;
    });
    notify('Parameters Reset', 'Restored baseline financial assumptions.', 'info');
  }, [activeBuilding.id, notify]);

  const updatePanelConfig = useCallback(
    (patch) => {
      setPanelOverrides((prev) => ({
        ...prev,
        [activeBuilding.id]: {
          ...(prev[activeBuilding.id] || {}),
          ...patch,
        },
      }));
    },
    [activeBuilding.id]
  );

  const syncLayoutToRoi = useCallback(() => {
    updateRoiParams({ systemCapacityKw: panelLayout.installedCapacityKw });
    notify(
      'Capacity Synced',
      `Applied ${panelLayout.installedCapacityKw} kW (${panelLayout.panelCount} panels) to Financial ROI.`,
      'success'
    );
  }, [panelLayout.installedCapacityKw, panelLayout.panelCount, updateRoiParams, notify]);

  /**
   * Routes uploaded rooftop image directly through Render backend (/api/analyze-roof-upload)
   * when backend is connected, or falls back to direct Gemini Vision API.
   */
  const runGeminiVisionAnalysis = useCallback(
    async (imagePayload = null) => {
      setGeminiLoading(true);
      try {
        let result;
        if (!settings.useMockData && imagePayload?.file) {
          const backendRes = await analyzeRoofWithBackend(
            {
              file: imagePayload.file,
              lat: activeBuilding.coordinates.lat,
              lng: activeBuilding.coordinates.lng,
            },
            settings.apiBaseUrl
          );
          result = {
            usable_percent: backendRes.usable_percent,
            obstacles: backendRes.obstacles || [],
            shadow_risk: backendRes.shadow_risk || 'Low',
            recommended_tilt_deg: activeBuilding.roof.tiltDeg,
            summary: `Analyzed via Render backend (${backendRes.source}). Detected ${
              (backendRes.obstacles || []).length
            } rooftop obstacles.`,
            model: backendHealth?.model || 'gemini-3.5-flash-lite',
            source: backendRes.source || 'render_backend_vision',
          };
        } else if (!settings.useMockData && imagePayload?.base64) {
          const backendRes = await analyzeRoofWithBackend(
            {
              imageBase64: imagePayload.base64,
              lat: activeBuilding.coordinates.lat,
              lng: activeBuilding.coordinates.lng,
            },
            settings.apiBaseUrl
          );
          result = {
            usable_percent: backendRes.usable_percent,
            obstacles: backendRes.obstacles || [],
            shadow_risk: backendRes.shadow_risk || 'Low',
            recommended_tilt_deg: activeBuilding.roof.tiltDeg,
            summary: `Analyzed via Render backend (${backendRes.source}).`,
            model: backendHealth?.model || 'gemini-3.5-flash-lite',
            source: backendRes.source || 'render_backend_vision',
          };
        } else if (!settings.useMockData && !getConfiguredGeminiKey(settings.geminiApiKey)) {
          const backendRes = await analyzeRoofWithBackend(
            {
              lat: activeBuilding.coordinates.lat,
              lng: activeBuilding.coordinates.lng,
            },
            settings.apiBaseUrl
          );
          result = {
            usable_percent: backendRes.usable_percent,
            obstacles: backendRes.obstacles || [],
            shadow_risk: backendRes.shadow_risk || 'Low',
            recommended_tilt_deg: activeBuilding.roof.tiltDeg,
            summary: `Analyzed via Render backend (${backendRes.source}). Upload a rooftop photo for live Gemini Vision obstacle inspection.`,
            model: backendHealth?.model || 'gemini-3.5-flash-lite',
            source: backendRes.source || 'render_backend',
          };
        } else {
          result = await analyzeRooftopWithGemini({
            building: activeBuilding,
            imageBase64: imagePayload?.base64 || null,
            mimeType: imagePayload?.mimeType || null,
            apiKeyOverride: settings.geminiApiKey,
          });
        }

        setGeminiInsights((prev) => ({
          ...prev,
          [activeBuilding.id]: {
            ...result,
            analyzedAt: new Date().toLocaleTimeString(),
          },
        }));

        setBuildings((prev) =>
          prev.map((b) => {
            if (b.id !== activeBuilding.id) return b;
            const usableAreaSqm = Math.round(
              (b.roof.totalAreaSqm * result.usable_percent) / 100
            );
            return {
              ...b,
              analysisStatus: 'Verified',
              roof: {
                ...b.roof,
                usableAreaSqm,
                utilizationPct: result.usable_percent,
                tiltDeg: result.recommended_tilt_deg,
                shadowCoveragePct:
                  result.shadow_risk === 'High'
                    ? 16.5
                    : result.shadow_risk === 'Medium'
                      ? 9.2
                      : 4.8,
              },
            };
          })
        );

        notify(
          'Rooftop AI Analysis Complete',
          `${result.usable_percent}% usable roof • Shadow risk: ${result.shadow_risk} (${result.source})`,
          'success'
        );
        return result;
      } catch (err) {
        notify(
          'AI Analysis Unavailable',
          err?.message || 'Falling back to baseline rooftop estimate.',
          'warning'
        );
        return null;
      } finally {
        setGeminiLoading(false);
      }
    },
    [activeBuilding, settings.useMockData, settings.apiBaseUrl, settings.geminiApiKey, backendHealth?.model, notify]
  );

  const exportCsvFromBackend = useCallback(async () => {
    try {
      const monthlyBillInr =
        Number(roiParams.monthlyBillInr) ||
        Math.max(
          500,
          Math.round(
            ((Number(roiParams.annualConsumptionKwh) || 12000) *
              (Number(roiParams.electricityTariffUsd) || 8.0)) /
              12
          )
        );
      await downloadBackendCsv(
        {
          area_sqm: activeBuilding.roof.totalAreaSqm,
          usable_percent: activeBuilding.roof.utilizationPct,
          building_type: roiParams.buildingType || activeBuilding.buildingType || 'residential',
          monthly_bill_inr: monthlyBillInr,
          lat: activeBuilding.coordinates.lat,
          lng: activeBuilding.coordinates.lng,
          tax_rate: roiParams.taxRate ?? 0.25,
          put_to_use_180_days: roiParams.putToUse180Days ?? true,
          use_live_irradiance: useLiveIrradiance,
        },
        settings.apiBaseUrl
      );
      notify('CSV Downloaded', 'Exported 25-year cashflow CSV from Render backend.', 'success');
    } catch (err) {
      notify('CSV Export Failed', err?.message || 'Could not export CSV from backend.', 'error');
    }
  }, [activeBuilding, roiParams, useLiveIrradiance, settings.apiBaseUrl, notify]);

  const value = {
    buildings,
    activeBuilding,
    activeBuildingId,
    analysisStatus,
    errorMessage,
    clearError: () => setErrorMessage(null),
    selectBuilding,
    runBuildingAnalysis,
    roiParams,
    roiResult,
    roiSyncing,
    updateRoiParams,
    resetRoiParams,
    useLiveIrradiance,
    setUseLiveIrradiance,
    exportCsvFromBackend,
    panelConfig,
    panelLayout,
    updatePanelConfig,
    syncLayoutToRoi,
    backendHealth,
    geminiLoading,
    activeGeminiInsight: geminiInsights[activeBuilding.id] || null,
    runGeminiVisionAnalysis,
    settings,
    setSettings,
    toasts,
    dismissToast,
    notifications,
    markAllNotificationsRead,
    notify,
  };

  return <SolarContext.Provider value={value}>{children}</SolarContext.Provider>;
}

export function useSolar() {
  const ctx = useContext(SolarContext);
  if (!ctx) {
    throw new Error('useSolar must be used within a SolarProvider');
  }
  return ctx;
}
