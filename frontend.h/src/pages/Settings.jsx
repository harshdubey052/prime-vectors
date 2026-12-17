import React, { useState } from 'react';
import { CheckCircle2, Database, Key, RefreshCw, Save, Server, Sparkles } from 'lucide-react';
import { useSolar } from '../context/SolarContext';
import { checkBackendHealth } from '../services/api';
import { maskApiKey, testGeminiConnection } from '../services/gemini';

export function Settings() {
  const { settings, setSettings, notify } = useSolar();
  const [testingConn, setTestingConn] = useState(false);
  const [connStatus, setConnStatus] = useState(null);
  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiStatus, setGeminiStatus] = useState(null);

  const handleSave = (e) => {
    e.preventDefault();
    notify('Settings Saved', 'Platform preferences updated for this session.', 'success');
  };

  const handleTestBackend = async () => {
    setTestingConn(true);
    setConnStatus(null);
    try {
      const data = await checkBackendHealth(settings.apiBaseUrl);
      setConnStatus({
        ok: true,
        text: `${data.service} • Vision Ready: ${data.vision_ready ? 'Yes' : 'No'} (${data.model}) • ${data.locations_count} locations`,
      });
      notify('Backend Reachable', `${data.service} responded 200 OK.`, 'success');
    } catch {
      setConnStatus({
        ok: false,
        text: `Backend offline or sleeping at ${settings.apiBaseUrl}. Using fallback telemetry.`,
      });
      notify(
        'Backend Offline',
        'Could not reach API server — using fallback telemetry.',
        'warning'
      );
    } finally {
      setTestingConn(false);
    }
  };

  const handleTestGemini = async () => {
    setTestingGemini(true);
    setGeminiStatus(null);
    try {
      const res = await testGeminiConnection(settings.geminiApiKey);
      setGeminiStatus(res);
      notify(
        res.ok ? 'Gemini API Connected' : 'Gemini Key Issue',
        res.message,
        res.ok ? 'success' : 'warning'
      );
    } catch (err) {
      setGeminiStatus({ ok: false, text: err?.message || 'Unable to verify key.' });
      notify('Gemini Check Failed', 'Could not reach Google AI Studio endpoint.', 'error');
    } finally {
      setTestingGemini(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-xl border border-solar-border bg-solar-card p-6 shadow-panel">
        <h2 className="text-base font-semibold text-solar-text">
          Backend API, Google AI Studio &amp; Map Settings
        </h2>
        <p className="mt-1 text-xs text-solar-muted">
          Configure REST API endpoints, Google AI Studio (Gemini) vision analysis, and map tile layers.
        </p>

        <form onSubmit={handleSave} className="mt-5 space-y-5 text-xs">
          {/* Backend URL */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 font-medium text-solar-muted">
              <Server className="h-3.5 w-3.5 text-[#5BA898]" />
              VITE_API_BASE_URL
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={settings.apiBaseUrl}
                onChange={(e) => setSettings((s) => ({ ...s, apiBaseUrl: e.target.value }))}
                className="flex-1 rounded-lg border border-solar-border bg-solar-secondary px-3.5 py-2 font-mono text-solar-text focus:border-[#32554F] focus:bg-solar-card focus:outline-none"
              />
              <button
                type="button"
                onClick={handleTestBackend}
                disabled={testingConn}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-solar-border bg-solar-secondary px-4 py-2 font-medium text-solar-text transition hover:border-[#32554F]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${testingConn ? 'animate-spin' : ''}`} />
                Test Backend
              </button>
            </div>
            {connStatus && (
              <p
                className={`mt-2 text-[11px] font-medium ${
                  connStatus.ok ? 'text-[#32554F]' : 'text-[#B34518]'
                }`}
              >
                {connStatus.text}
              </p>
            )}
          </div>

          {/* Google AI Studio (Gemini) Key */}
          <div className="rounded-xl border border-[#080809] bg-[#080809] p-4 text-[#FEFEFE]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 font-semibold text-[#FEFEFE]">
                <Sparkles className="h-3.5 w-3.5 text-[#BC9C54]" />
                Google AI Studio (Gemini Vision API Key)
              </label>
              <span className="rounded-full bg-[#5BA898]/20 px-2.5 py-0.5 font-mono text-[10px] text-[#5BA898]">
                Active: {maskApiKey(settings.geminiApiKey)}
              </span>
            </div>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="password"
                value={settings.geminiApiKey}
                onChange={(e) => setSettings((s) => ({ ...s, geminiApiKey: e.target.value }))}
                placeholder="Paste Google AI Studio key..."
                className="flex-1 rounded-lg border border-[#B0C0B5]/25 bg-white/5 px-3.5 py-2 font-mono text-[#FEFEFE] placeholder:text-[#B0C0B5]/60 focus:border-[#5BA898] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleTestGemini}
                disabled={testingGemini}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#5BA898] px-4 py-2 font-semibold text-[#080809] transition hover:bg-[#6fb8a9]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${testingGemini ? 'animate-spin' : ''}`} />
                Test Gemini Key
              </button>
            </div>
            {geminiStatus && (
              <p
                className={`mt-2 text-[11px] font-medium ${
                  geminiStatus.ok ? 'text-[#5BA898]' : 'text-[#BC9C54]'
                }`}
              >
                {geminiStatus.message || geminiStatus.text}
              </p>
            )}
            <p className="mt-2 text-[11px] text-[#B0C0B5]">
              Powers Gemini rooftop obstacle &amp; shading analysis. Note: Google AI Studio keys cannot authenticate Google Maps Platform tiles (those require a GCP Maps key starting with <code className="text-[#BC9C54]">AIza</code>), so live aerial imagery uses Esri World Imagery + OpenStreetMap geocoding.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-solar-border bg-solar-secondary/50 p-4">
              <div>
                <p className="flex items-center gap-1.5 font-semibold text-solar-text">
                  <Database className="h-3.5 w-3.5 text-[#BC9C54]" />
                  Use Local Demo Mock Data
                </p>
                <p className="mt-1 text-[11px] text-solar-muted">
                  Routes service calls to src/data/mockData.js
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.useMockData}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, useMockData: e.target.checked }))
                }
                className="h-4 w-4 accent-[#32554F]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-solar-border bg-solar-secondary/50 p-4">
              <div>
                <p className="flex items-center gap-1.5 font-semibold text-solar-text">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#5BA898]" />
                  Display Currency
                </p>
                <p className="mt-1 text-[11px] text-solar-muted">
                  INR (₹) matches Jaipur Render backend; USD ($) for US presets
                </p>
              </div>
              <select
                value={settings.currency}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, currency: e.target.value }))
                }
                className="rounded-lg border border-solar-border bg-solar-card px-2.5 py-1.5 font-mono text-xs text-solar-text focus:outline-none"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-solar-border bg-solar-secondary/60 p-4">
            <p className="flex items-center gap-1.5 font-semibold text-solar-text">
              <Key className="h-3.5 w-3.5 text-[#32554F]" />
              Satellite Tile Provider Status
            </p>
            <p className="mt-1 text-[11px] text-solar-muted">
              {import.meta.env.VITE_SATELLITE_API_KEY
                ? 'Custom satellite tile API key detected in environment variables.'
                : 'Using Esri World Imagery (live aerial satellite tiles) + OpenStreetMap Nominatim geocoding, with Alabaster GIS & Illustrative Aerial fallbacks.'}
            </p>
          </div>

          <div className="flex justify-end border-t border-solar-border pt-4">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#080809] px-4 py-2 text-xs font-semibold text-[#FEFEFE] transition hover:bg-[#32554F]"
            >
              <Save className="h-3.5 w-3.5 text-[#5BA898]" />
              Save Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Settings;
