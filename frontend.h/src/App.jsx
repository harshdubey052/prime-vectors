import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { SolarProvider } from './context/SolarContext';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/Dashboard';
import SatelliteAnalysis from './pages/SatelliteAnalysis';
import RoofModel3D from './pages/RoofModel3D';
import PanelLayout from './pages/PanelLayout';
import FinancialROI from './pages/FinancialROI';
import EnergyAnalytics from './pages/EnergyAnalytics';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

const PAGE_TITLES = {
  '/': 'Overview Dashboard',
  '/satellite': 'Satellite Rooftop Analysis',
  '/roof-3d': '3D Roof Model',
  '/panel-layout': 'Solar Panel Layout',
  '/financial-roi': 'Financial ROI Calculator',
  '/energy-analytics': 'Energy Analytics',
  '/reports': 'Reports & PDF Export',
  '/settings': 'Platform Settings',
};

function AppRoutes() {
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname] || 'SOLARSCOPE';

  return (
    <DashboardLayout pageTitle={pageTitle}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/satellite" element={<SatelliteAnalysis />} />
        <Route path="/roof-3d" element={<RoofModel3D />} />
        <Route path="/panel-layout" element={<PanelLayout />} />
        <Route path="/financial-roi" element={<FinancialROI />} />
        <Route path="/energy-analytics" element={<EnergyAnalytics />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SolarProvider>
        <AppRoutes />
      </SolarProvider>
    </BrowserRouter>
  );
}
