import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

export function StatCard({
  title,
  value,
  unit,
  description,
  icon: Icon,
  trend,
  trendPositive = true,
  accent = 'amber',
}) {
  const accentStyles = {
    amber: 'text-[#8C6D2E] bg-[#BC9C54]/15 border-[#BC9C54]/35',
    blue: 'text-[#32554F] bg-[#5BA898]/15 border-[#5BA898]/35',
    success: 'text-[#32554F] bg-[#32554F]/10 border-[#32554F]/25',
    warning: 'text-[#B34518] bg-[#B34518]/10 border-[#B34518]/25',
  };

  return (
    <div className="group relative overflow-hidden rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel transition duration-200 hover:border-[#5BA898]/60">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-solar-muted">
            {title}
          </p>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold tracking-tight text-solar-text tabular-nums xl:text-[26px]">
              {value}
            </span>
            {unit && (
              <span className="text-xs font-medium text-solar-muted">{unit}</span>
            )}
          </div>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
              accentStyles[accent] || accentStyles.amber
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-solar-border/70 pt-3">
        <p className="truncate text-xs text-solar-muted">{description}</p>
        {trend && (
          <span
            className={`inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium ${
              trendPositive
                ? 'bg-[#5BA898]/15 text-[#32554F]'
                : 'bg-[#B34518]/10 text-[#B34518]'
            }`}
          >
            {trendPositive ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}

export default StatCard;
