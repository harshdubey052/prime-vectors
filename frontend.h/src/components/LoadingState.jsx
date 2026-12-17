import React from 'react';
import { Loader2, Radar } from 'lucide-react';

export function LoadingState({
  title = 'Processing Satellite Telemetry',
  description = 'Running rooftop segmentation, shading vectors, and solar irradiance modeling...',
  compact = false,
}) {
  if (compact) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-solar-border bg-solar-card px-4 py-3 text-sm text-solar-muted shadow-panel">
        <Loader2 className="h-4 w-4 animate-spin text-[#5BA898]" />
        <span>{title}</span>
      </div>
    );
  }

  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-solar-border bg-solar-card p-8 text-center shadow-panel">
      <div className="relative mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#5BA898]/40 bg-[#5BA898]/15">
        <Radar className="h-6 w-6 animate-pulse text-[#32554F]" />
      </div>
      <h3 className="text-base font-semibold text-solar-text">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs text-solar-muted">{description}</p>
    </div>
  );
}

export default LoadingState;
