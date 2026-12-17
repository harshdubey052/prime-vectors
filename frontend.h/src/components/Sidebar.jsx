import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Box,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  FileBarChart2,
  Grid,
  LayoutDashboard,
  Satellite,
  Settings,
  Sun,
  X,
} from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/satellite', label: 'Satellite Analysis', icon: Satellite },
  { to: '/roof-3d', label: '3D Roof Model', icon: Box },
  { to: '/panel-layout', label: 'Solar Panel Layout', icon: Grid },
  { to: '/financial-roi', label: 'Financial ROI', icon: DollarSign },
  { to: '/energy-analytics', label: 'Energy Analytics', icon: Activity },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const sidebarContent = (
    <div className="flex h-full flex-col justify-between border-r border-[#B0C0B5]/20 bg-[#080809] text-[#FEFEFE]">
      {/* Brand Header */}
      <div>
        <div className="flex h-16 items-center justify-between border-b border-[#B0C0B5]/15 px-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#5BA898] to-[#32554F] text-[#FEFEFE] shadow-glow">
              <Sun className="h-5 w-5 stroke-[2.25]" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-wider text-[#FEFEFE]">
                  SOLARSCOPE
                </p>
                <p className="truncate text-[10px] font-medium text-[#B0C0B5]">
                  Solar Intelligence Platform
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-md p-1.5 text-[#B0C0B5] transition hover:bg-[#32554F]/40 hover:text-[#FEFEFE] lg:inline-flex"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-[#B0C0B5] transition hover:bg-[#32554F]/40 hover:text-[#FEFEFE] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 p-3" aria-label="Primary Navigation">
          {!collapsed && (
            <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-[#B0C0B5]/65">
              Platform Modules
            </p>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onCloseMobile}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium transition ${
                    isActive
                      ? 'border border-[#5BA898]/45 bg-[#32554F]/45 text-[#FEFEFE] shadow-sm'
                      : 'border border-transparent text-[#B0C0B5] hover:bg-white/5 hover:text-[#FEFEFE]'
                  } ${collapsed ? 'justify-center px-2' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-[#5BA898]' : 'text-[#B0C0B5] group-hover:text-[#FEFEFE]'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Profile */}
      <div className="border-t border-[#B0C0B5]/15 p-3">
        <div
          className={`flex items-center gap-3 rounded-lg border border-[#B0C0B5]/20 bg-[#121615] p-2.5 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#BC9C54] to-[#5BA898] text-xs font-bold text-[#080809]">
            AM
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#FEFEFE]">Alex Mercer</p>
              <p className="truncate text-[10px] text-[#B0C0B5]">
                Lead Solar Analyst • Pro
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#080809]/65 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-64">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}

export default Sidebar;
