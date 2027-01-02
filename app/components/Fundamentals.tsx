"use client";

import React from "react";
import { Scale } from "lucide-react";
import { crore, pct, ratio, type Fundamentals as F } from "../lib/api";
import { Chip, Empty, Panel, PanelHead, Skeleton } from "./ui";
import Term from "./Term";
import type { GLOSSARY } from "../lib/glossary";

/* A raw P/E is not evidence. Where it sits against the company's own sector is.
   Every row therefore carries a percentile bar, and "good" is direction-aware:
   cheap is good for a multiple, high is good for a margin. */
type Row = {
  key: string;
  label: string;
  term?: keyof typeof GLOSSARY;
  fmt: (n: number) => string;
  lowerIsBetter?: boolean;
  hint?: string;
};

const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: "Is it cheap or expensive?",
    rows: [
      { term: "pe", key: "trailing_pe", label: "P/E (trailing)", fmt: (n) => ratio(n, 1), lowerIsBetter: true },
      { term: "forwardPe", key: "forward_pe", label: "P/E (forward)", fmt: (n) => ratio(n, 1), lowerIsBetter: true },
      { term: "pb", key: "price_to_book", label: "Price / book", fmt: (n) => ratio(n, 2), lowerIsBetter: true },
      { term: "peg", key: "peg_ratio", label: "PEG", fmt: (n) => ratio(n, 2), lowerIsBetter: true,
        hint: "P/E relative to growth — under 1 is often called cheap for the growth" },
    ],
  },
  {
    title: "How much does it earn?",
    rows: [
      { term: "roe", key: "return_on_equity", label: "Return on equity", fmt: (n) => pct(n, 1, false) },
      { term: "netMargin", key: "profit_margin", label: "Net margin", fmt: (n) => pct(n, 1, false) },
      { term: "opMargin", key: "operating_margin", label: "Operating margin", fmt: (n) => pct(n, 1, false) },
    ],
  },
  {
    title: "Is it growing?",
    rows: [
      { term: "revGrowth", key: "revenue_growth", label: "Revenue growth", fmt: (n) => pct(n, 1) },
      { term: "earningsGrowth", key: "earnings_growth", label: "Earnings growth", fmt: (n) => pct(n, 1) },
    ],
  },
  {
    title: "Is it on solid ground?",
    rows: [
      { term: "debtEquity", key: "debt_to_equity", label: "Debt / equity", fmt: (n) => ratio(n, 1), lowerIsBetter: true },
      { key: "current_ratio", label: "Current ratio", fmt: (n) => ratio(n, 2) },
      { key: "dividend_yield", label: "Dividend yield", fmt: (n) => pct(n, 2, false) },
    ],
  },
];

function MetricRow({ row, value, percentile }: {
  row: Row; value: number; percentile?: number;
}) {
  // Percentile is always "share of peers below". Flip it for metrics where
  // being low is the good outcome, so the bar always means "better".
  const strength = percentile == null
    ? null
    : row.lowerIsBetter ? 1 - percentile : percentile;

  const tone = strength == null ? "bg-ink-500"
    : strength >= 0.7 ? "bg-up"
    : strength <= 0.3 ? "bg-down"
    : "bg-brass";

  return (
    <div className="py-2.5">
      <div className="flex items-baseline justify-between gap-3 mb-1.5">
        <span className="text-[13.5px] text-chalk-soft">
          {row.term ? <Term k={row.term}>{row.label}</Term> : row.label}
        </span>
        <span className="num text-[14px] font-semibold text-chalk shrink-0">
          {row.fmt(value)}
        </span>
      </div>
      {strength != null && (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1 rounded-full bg-ink-700 overflow-hidden">
            <div className={`h-full rounded-full origin-left animate-bar-grow ${tone}`}
                 style={{ width: `${Math.max(2, strength * 100)}%` }} />
          </div>
          <span className="num text-[11px] text-chalk-dim w-20 text-right shrink-0">
            beats {Math.round(strength * 100)}%
          </span>
        </div>
      )}
    </div>
  );
}

export default function FundamentalsPanel({ data }: { data: F | null }) {
  if (!data) {
    return (
      <Panel className="overflow-hidden">
        <PanelHead icon={Scale} title="The business in numbers" />
        <div className="p-5 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-6" />)}
        </div>
      </Panel>
    );
  }

  if (!data.available || !data.fundamentals) {
    return (
      <Panel className="overflow-hidden">
        <PanelHead icon={Scale} title="The business in numbers" />
        <Empty icon={Scale} title="No numbers yet"
          body={"We don't have published accounts for this company."} />
      </Panel>
    );
  }

  const f = data.fundamentals;
  const p = data.sector_percentiles ?? {};
  const num = (k: string) => {
    const v = f[k];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  };

  return (
    <Panel className="overflow-hidden">
      <PanelHead icon={Scale} title="The business in numbers" right={
        data.peer_count ? (
          <span className="label"><Term k="sectorPercentile">vs {data.peer_count} similar companies</Term></span>
        ) : undefined
      } />

      <div className="px-5 py-4 border-b border-ink-600 flex flex-wrap items-center gap-x-6 gap-y-2">
        <div>
          <div className="label mb-0.5"><Term k="marketCap">Market cap</Term></div>
          <div className="num text-sm font-semibold text-chalk">{crore(num("market_cap"))}</div>
        </div>
        {f.sector && <Chip tone="brass">{String(f.sector)}</Chip>}
        {f.industry && (
          <span className="text-[13px] text-chalk-dim truncate">{String(f.industry)}</span>
        )}
      </div>

      <div className="p-5 space-y-5">
        {GROUPS.map((g) => {
          const present = g.rows.filter((r) => num(r.key) !== null);
          if (!present.length) return null;
          return (
            <div key={g.title}>
              <h4 className="label mb-1">{g.title}</h4>
              <div className="divide-y divide-ink-600/70">
                {present.map((r) => (
                  <MetricRow key={r.key} row={r}
                             value={num(r.key) as number}
                             percentile={p[r.key]} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-5 py-3 border-t border-ink-600">
        <p className="text-[12px] text-chalk-dim leading-relaxed">
          A longer bar is better. It shows how this company compares with others in its
          industry.
        </p>
      </div>
    </Panel>
  );
}
