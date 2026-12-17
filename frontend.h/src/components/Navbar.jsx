import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Menu,
  Radio,
  X,
} from 'lucide-react';
import { useSolar } from '../context/SolarContext';
import SearchBar from './SearchBar';

export function Navbar({ pageTitle, onOpenMobileMenu }) {
  const {
    activeBuilding,
    analysisStatus,
    notifications,
    markAllNotificationsRead,
    settings,
    backendHealth,
  } = useSolar();

  const [showNotifs, setShowNotifs] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-solar-border bg-[#FEFEFE]/90 px-4 backdrop-blur-md lg:px-6">
      {/* Left: Mobile toggle + Current Page Title */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg border border-solar-border bg-solar-secondary p-2 text-solar-muted transition hover:text-solar-text lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-sm font-semibold tracking-tight text-solar-text sm:text-base">
            {pageTitle}
          </h1>
          <p className="hidden text-[11px] text-solar-muted sm:block">
            Active Site: <span className="font-medium text-solar-text">{activeBuilding.name}</span> •{' '}
            {activeBuilding.city}
          </p>
        </div>
      </div>

      {/* Center: Global Search */}
      <div className="hidden max-w-md flex-1 md:block">
        <SearchBar
          compact
          placeholder="Jump to building or search location..."
        />
      </div>

      {/* Right: Status Indicator + Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Analysis Status Indicator */}
        <div
          className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${
            analysisStatus === 'analyzing'
              ? 'border-[#BC9C54]/50 bg-[#BC9C54]/15 text-[#7A6128]'
              : analysisStatus === 'error'
                ? 'border-[#B34518]/40 bg-[#B34518]/10 text-[#B34518]'
                : 'border-[#5BA898]/45 bg-[#5BA898]/15 text-[#32554F]'
          }`}
        >
          {analysisStatus === 'analyzing' ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Scanning Roof...</span>
            </>
          ) : (
            <>
              <Radio className="h-3 w-3" />
              <span>
                {settings.useMockData
                  ? 'Demo Telemetry'
                  : backendHealth?.ok
                    ? 'Render API Live'
                    : backendHealth?.ok === false
                      ? 'Backend Fallback'
                      : 'Connecting API...'}
              </span>
            </>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifs((v) => !v);
              setShowHelp(false);
            }}
            aria-label="Notifications"
            className="relative rounded-lg border border-solar-border bg-solar-card p-2 text-solar-muted transition hover:border-[#32554F]/40 hover:text-solar-text"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#B34518] text-[10px] font-bold text-[#FEFEFE]">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-solar-border bg-solar-card shadow-xl">
              <div className="flex items-center justify-between border-b border-solar-border px-4 py-2.5">
                <span className="text-xs font-semibold text-solar-text">System Alerts</span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-medium text-[#32554F] hover:underline"
                >
                  Mark all read
                </button>
              </div>
              <div className="max-h-72 divide-y divide-solar-border/60 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`px-4 py-3 ${n.read ? 'opacity-60' : 'bg-[#EDF1EE]/70'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-solar-text">{n.title}</p>
                      <span className="text-[10px] text-solar-muted">{n.time}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-solar-muted">{n.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Help Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowHelp((v) => !v);
              setShowNotifs(false);
            }}
            aria-label="Platform Help"
            className="rounded-lg border border-solar-border bg-solar-card p-2 text-solar-muted transition hover:border-[#32554F]/40 hover:text-solar-text"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          {showHelp && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-solar-border bg-solar-card p-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-solar-text">
                  SOLARSCOPE Quick Guide
                </h4>
                <button
                  type="button"
                  onClick={() => setShowHelp(false)}
                  className="text-solar-muted hover:text-solar-text"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <ul className="mt-2.5 space-y-2 text-[11px] text-solar-muted">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#BC9C54]" />
                  <span>
                    Search any building name or city to dynamically recompute rooftop telemetry and ROI.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5BA898]" />
                  <span>
                    No satellite API key is active; map uses OpenStreetMap &amp; illustrative demo geometry.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#32554F]" />
                  <span>
                    Export structured project financials on the Reports page via Download PDF or Print.
                  </span>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* User Avatar */}
        <div
          title="Alex Mercer — Lead Solar Analyst"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#B0C0B5] bg-[#080809] text-xs font-semibold text-[#FEFEFE]"
        >
          AM
        </div>
      </div>
    </header>
  );
}

export default Navbar;
