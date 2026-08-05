import React from "react";
import type { Summary } from "@/lib/attrition";
import { count, percent, usd } from "@/lib/format";

interface StatProps {
  label: string;
  value: string;
  detail?: string;
  tone?: "neutral" | "negative";
  unit?: string;
}

const toneClass = { neutral: "text-ink", negative: "text-negative" } as const;

const Stat: React.FC<StatProps> = ({ label, value, detail, tone = "neutral", unit }) => (
  <div className="flex flex-col gap-2.5 bg-card px-5 py-5">
    <span className="eyebrow">
      {label}
      {unit && <span className="ml-1.5 text-ink-faint">{unit}</span>}
    </span>
    <span className={`stat-figure whitespace-nowrap ${toneClass[tone]}`}>{value}</span>
    <span className="h-4 truncate text-xs text-ink-faint tnum">{detail ?? ""}</span>
  </div>
);

/* gap-px over a border-coloured background draws the hairline grid for us, so
   the dividers stay correct at every breakpoint without per-cell rules. */
const SummaryStats: React.FC<{ summary: Summary }> = ({ summary }) => (
  <div className="grid grid-cols-1 gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
    <Stat label="Employees" value={count(summary.total)} detail="records analysed" />
    <Stat
      label="Left"
      value={count(summary.left)}
      detail={`${percent(summary.rate)} of headcount`}
      tone="negative"
    />
    <Stat
      label="Attrition Rate"
      value={percent(summary.rate)}
      detail="all departments"
      tone="negative"
    />
    <Stat label="Average Age" value={summary.avgAge.toFixed(1)} detail="years" />
    <Stat label="Average Income" unit="USD" value={usd(summary.avgIncome)} detail="per month" />
    <Stat
      label="Average Tenure"
      value={summary.avgTenure.toFixed(1)}
      detail="years at company"
    />
  </div>
);

export default SummaryStats;
