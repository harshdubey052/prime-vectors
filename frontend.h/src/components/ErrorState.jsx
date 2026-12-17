import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export function ErrorState({
  title = 'Telemetry Unavailable',
  message = 'Unable to load rooftop analysis data. Verify your connection or switch to demo mode.',
  onRetry,
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-[#B34518]/35 bg-solar-card p-8 text-center shadow-panel">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#B34518]/35 bg-[#B34518]/10">
        <AlertTriangle className="h-5 w-5 text-[#B34518]" />
      </div>
      <h3 className="text-sm font-semibold text-solar-text">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-solar-muted">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#080809] px-3.5 py-1.5 text-xs font-medium text-[#FEFEFE] transition hover:bg-[#32554F]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#BC9C54]" />
          Retry Analysis
        </button>
      )}
    </div>
  );
}

export default ErrorState;
