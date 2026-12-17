import React, { useState } from 'react';
import { CheckCircle2, Info, AlertTriangle, X, XCircle } from 'lucide-react';
import { useSolar } from '../context/SolarContext';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

export function DashboardLayout({ pageTitle, children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { toasts, dismissToast } = useSolar();

  const toastIcon = (type) => {
    if (type === 'success') return <CheckCircle2 className="h-4 w-4 text-[#5BA898]" />;
    if (type === 'warning') return <AlertTriangle className="h-4 w-4 text-[#BC9C54]" />;
    if (type === 'error') return <XCircle className="h-4 w-4 text-[#B34518]" />;
    return <Info className="h-4 w-4 text-[#5BA898]" />;
  };

  return (
    <div className="flex min-h-screen bg-solar-bg text-solar-text">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          pageTitle={pageTitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="no-print fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-start gap-2.5 rounded-xl border border-[#B0C0B5]/35 bg-[#080809]/95 p-3.5 text-[#FEFEFE] shadow-2xl backdrop-blur-md"
            >
              <div className="mt-0.5 shrink-0">{toastIcon(toast.type)}</div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#FEFEFE]">{toast.title}</p>
                <p className="mt-0.5 text-[11px] text-[#B0C0B5]">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-[#B0C0B5] hover:text-[#FEFEFE]"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default DashboardLayout;
