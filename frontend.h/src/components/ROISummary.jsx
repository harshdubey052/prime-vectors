import React from 'react';
import { ArrowRight, DollarSign, ShieldCheck, TrendingUp } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export function ROISummary({ roi, onOpenFinancials }) {
  const rows = [
    {
      label: 'Total Installation CapEx',
      value: formatCurrency(roi.totalInstallCost),
      tone: 'text-solar-text',
    },
    {
      label: 'Est. Subsidy / Incentive Offset',
      value: `- ${formatCurrency(roi.subsidyAmount)}`,
      tone: 'text-[#5BA898]',
    },
    {
      label: 'Net Initial Investment',
      value: formatCurrency(roi.netInvestment),
      tone: 'text-[#8C6D2E] font-semibold',
    },
    {
      label: 'Annual Electricity Savings',
      value: formatCurrency(roi.annualElectricitySavings),
      tone: 'text-[#32554F]',
    },
    {
      label: 'Net Annual Benefit (after O&M)',
      value: formatCurrency(roi.netAnnualBenefit),
      tone: 'text-[#32554F] font-semibold',
    },
  ];

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-solar-border bg-solar-card p-5 shadow-panel">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-solar-text">Financial ROI Snapshot</h3>
            <p className="text-xs text-solar-muted">
              25-year FinTech projection (illustrative assumptions)
            </p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#5BA898]/35 bg-[#5BA898]/15">
            <TrendingUp className="h-4 w-4 text-[#32554F]" />
          </div>
        </div>

        {/* High-contrast Obsidian summary band inspired by editorial FinTech UI */}
        <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl border border-[#080809] bg-[#080809] p-3.5 text-[#FEFEFE]">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#B0C0B5]">25-Yr ROI</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-[#5BA898]">
              {roi.roiPercentage}%
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#B0C0B5]">Payback</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-[#BC9C54]">
              {roi.estimatedPaybackYears} yrs
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#B0C0B5]">25-Yr Net</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-[#FEFEFE]">
              {formatCurrency(roi.net25YearProfit, { compact: true })}
            </p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-solar-border/60">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between py-2.5 text-xs">
              <span className="text-solar-muted">{row.label}</span>
              <span className={`font-mono tabular-nums ${row.tone}`}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-solar-border/70 pt-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-solar-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-[#5BA898]" />
          Estimated IRR ~{roi.irrApproxPct}%
        </span>
        {onOpenFinancials && (
          <button
            type="button"
            onClick={onOpenFinancials}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#32554F] transition hover:text-[#B34518]"
          >
            <DollarSign className="h-3.5 w-3.5" />
            Model ROI
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export default ROISummary;
