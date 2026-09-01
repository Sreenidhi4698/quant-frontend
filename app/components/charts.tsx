"use client";

import React, { useMemo, useState } from "react";
import {
  Area, Bar, BarChart, CartesianGrid, ComposedChart, Line,
  ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell,
} from "recharts";
import type { Bar as PriceBar } from "../lib/api";
import { inr, pct } from "../lib/api";

const AXIS = "#66727F";
const GRID = "rgba(35,44,54,0.85)";

const tipStyle = {
  backgroundColor: "#12171d",
  border: "1px solid #33404d",
  borderRadius: 10,
  fontSize: 12,
  boxShadow: "0 12px 32px rgba(0,0,0,.55)",
  padding: "10px 12px",
} as const;

/* ------------------------------------------------------- Price chart */

const RANGES = [
  { key: "1M", bars: 22 }, { key: "6M", bars: 128 }, { key: "1Y", bars: 252 },
  { key: "5Y", bars: 1300 }, { key: "MAX", bars: Infinity },
] as const;

export function PriceChart({ data }: { data: PriceBar[] }) {
  const [range, setRange] = useState<string>("1Y");
  const [showBands, setShowBands] = useState(true);

  const view = useMemo(() => {
    const n = RANGES.find((r) => r.key === range)?.bars ?? 252;
    const slice = n === Infinity ? data : data.slice(-n);
    return slice.map((d) => ({
      ...d,
      // Recharts stacks the band as base + height so the fill sits between them.
      bandBase: d.bb_lower ?? null,   // stack floor
      bandSpan: d.bb_upper != null && d.bb_lower != null ? d.bb_upper - d.bb_lower : null,
    }));
  }, [data, range]);

  const domain = useMemo<[number, number]>(() => {
    const vals: number[] = [];
    for (const d of view) {
      for (const v of [d.close, d.sma_50, showBands ? d.bb_upper : null, showBands ? d.bb_lower : null])
        if (typeof v === "number" && Number.isFinite(v)) vals.push(v);
    }
    if (!vals.length) return [0, 1];
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = (hi - lo || hi || 1) * 0.06;
    return [Math.max(0, lo - pad), hi + pad];
  }, [view, showBands]);

  const first = view[0]?.close ?? 0;
  const last = view[view.length - 1]?.close ?? 0;
  const change = first ? last / first - 1 : 0;
  const rising = change >= 0;
  const stroke = rising ? "#3FB98C" : "#E5604D";

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <div className="flex items-baseline gap-3">
          <span className="label">Price history</span>
          <span className={`num text-xs font-semibold ${rising ? "text-up" : "text-down"}`}>
            {pct(change)} <span className="text-chalk-dim font-normal">over {range}</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowBands((s) => !s)}
            className={`px-2.5 py-1 rounded-md font-mono text-[10px] uppercase tracking-wider border transition-colors
              ${showBands ? "border-brass/40 text-brass bg-brass-wash" : "border-ink-600 text-chalk-dim hover:text-chalk-soft"}`}
          >Bands</button>
          <div className="flex bg-ink-900 border border-ink-600 rounded-lg p-0.5">
            {RANGES.map((r) => (
              <button key={r.key} onClick={() => setRange(r.key)}
                className={`px-2.5 py-1 rounded-md font-mono text-[10px] font-semibold transition-colors
                  ${range === r.key ? "bg-brass text-ink" : "text-chalk-faint hover:text-chalk"}`}>
                {r.key}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={view} margin={{ top: 6, right: 4, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={stroke} stopOpacity={0.26} />
                <stop offset="100%" stopColor={stroke} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="date" stroke={AXIS} tick={{ fontSize: 10, fontFamily: "var(--font-mono)" }}
                   tickMargin={10} minTickGap={48} axisLine={false} tickLine={false} />
            <YAxis orientation="right" domain={domain} allowDataOverflow stroke={AXIS}
                   tick={{ fontSize: 10, fontFamily: "var(--font-mono)" }}
                   axisLine={false} tickLine={false} width={58}
                   tickFormatter={(v) => `₹${Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`} />
            <Tooltip
              contentStyle={tipStyle}
              labelStyle={{ color: "#66727F", fontSize: 11, marginBottom: 6, fontFamily: "var(--font-mono)" }}
              itemStyle={{ fontSize: 12, fontFamily: "var(--font-mono)" }}
              formatter={((v: unknown, n: unknown) => {
                if (n === "Volatility band" || v == null) return null;
                return [inr(Number(v)), String(n)];
              }) as never}
            />
            {showBands && (
              <>
                <Area dataKey="bandBase" stackId="band" stroke="none" fill="transparent" name="Volatility band" isAnimationActive={false} />
                <Area dataKey="bandSpan" stackId="band" stroke="none" fill="#33404d" fillOpacity={0.22} name="Volatility band" isAnimationActive={false} />
              </>
            )}
            <Area type="monotone" dataKey="close" stroke="none" fill="url(#priceFill)" name="Close" />
            <Line type="monotone" dataKey="close" stroke={stroke} strokeWidth={2} dot={false}
                  name="Close" animationDuration={800} />
            <Line type="monotone" dataKey="sma_50" stroke="#E0A548" strokeWidth={1.25} dot={false}
                  strokeDasharray="4 4" name="50-day average" animationDuration={800} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ------------------------------------------------- Decile calibration */

export function DecileChart({
  deciles, highlight,
}: { deciles: { decile: number; mean_return: number }[]; highlight?: number }) {
  return (
    <ResponsiveContainer width="100%" height={150}>
      <BarChart data={deciles} margin={{ top: 6, right: 4, bottom: 0, left: -18 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="decile" stroke={AXIS} tick={{ fontSize: 10, fontFamily: "var(--font-mono)" }}
               axisLine={false} tickLine={false} />
        <YAxis stroke={AXIS} tick={{ fontSize: 10, fontFamily: "var(--font-mono)" }}
               axisLine={false} tickLine={false} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
        <Tooltip contentStyle={tipStyle} cursor={{ fill: "rgba(255,255,255,.03)" }}
                 labelFormatter={(l) => `Decile ${l}`}
                 formatter={((v: unknown) => [pct(Number(v)), "Historical mean"]) as never} />
        <Bar dataKey="mean_return" radius={[3, 3, 0, 0]} animationDuration={700}>
          {deciles.map((d) => (
            <Cell key={d.decile}
                  fill={highlight === d.decile ? "#E0A548" : "#33404d"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* --------------------------------------------------- Attribution bars */

export function AttributionBars({ items }: { items: { feature: string; impact: number }[] }) {
  const max = Math.max(...items.map((i) => Math.abs(i.impact)), 1e-9);
  return (
    <div className="space-y-2.5">
      {items.map((it, i) => {
        const w = (Math.abs(it.impact) / max) * 100;
        const positive = it.impact >= 0;
        return (
          <div key={it.feature} className="grid grid-cols-[1fr_auto] gap-2 items-center">
            <div>
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-[11px] text-chalk-soft truncate pr-2">{it.feature}</span>
                <span className={`num text-[10px] font-semibold ${positive ? "text-up" : "text-down"}`}>
                  {positive ? "+" : ""}{(it.impact * 100).toFixed(2)}%
                </span>
              </div>
              <div className="h-1.5 bg-ink-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full origin-left animate-bar-grow ${positive ? "bg-up" : "bg-down"}`}
                  style={{ width: `${w}%`, animationDelay: `${i * 70}ms` }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------- Equity curve */

export function EquityCurve({ data }: { data: { date: string; value: number }[] }) {
  const first = data[0]?.value ?? 0;
  const last = data[data.length - 1]?.value ?? 0;
  const rising = last >= first;
  const stroke = rising ? "#3FB98C" : "#E5604D";
  return (
    <ResponsiveContainer width="100%" height={190}>
      <ComposedChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: -8 }}>
        <defs>
          <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity={0.24} />
            <stop offset="100%" stopColor={stroke} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="date" stroke={AXIS} tick={{ fontSize: 10, fontFamily: "var(--font-mono)" }}
               axisLine={false} tickLine={false} minTickGap={40} />
        <YAxis stroke={AXIS} tick={{ fontSize: 10, fontFamily: "var(--font-mono)" }}
               axisLine={false} tickLine={false} width={54}
               tickFormatter={(v) => `₹${(Number(v) / 1000).toFixed(0)}K`} />
        <ReferenceLine y={first} stroke="#33404d" strokeDasharray="3 3" />
        <Tooltip contentStyle={tipStyle} formatter={((v: unknown) => [inr(Number(v)), "Value"]) as never} />
        <Area type="monotone" dataKey="value" stroke="none" fill="url(#eqFill)" />
        <Line type="monotone" dataKey="value" stroke={stroke} strokeWidth={2} dot={false}
              animationDuration={800} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
