"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

/* ---------------------------------------------------------------- Panel */

export function Panel({
  children, className = "", hover = false, ...rest
}: React.HTMLAttributes<HTMLDivElement> & { hover?: boolean }) {
  return (
    <div className={`panel ${hover ? "panel-hover" : ""} ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function PanelHead({
  icon: Icon, title, right,
}: { icon?: React.ElementType; title: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-ink-600">
      <div className="flex items-center gap-2 min-w-0">
        {Icon && <Icon size={13} className="text-brass shrink-0" />}
        <h3 className="label truncate">{title}</h3>
      </div>
      {right}
    </div>
  );
}

/* ------------------------------------------------------------- CountUp */

/** Animates to `value` with an ease-out curve. Respects reduced motion. */
export function CountUp({
  value, format, duration = 900, className = "",
}: { value: number; format: (n: number) => string; duration?: number; className?: string }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    if (typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value); return;
    }
    const start = performance.now();
    const a = from.current, b = value;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(a + (b - a) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else from.current = b;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <span className={`num ${className}`}>{format(shown)}</span>;
}

/* ---------------------------------------------------------------- Delta */

export function Delta({
  value, format, size = "md", showIcon = true,
}: {
  value: number | null | undefined;
  format: (n: number) => string;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
}) {
  const tone = value == null ? "flat" : value > 0 ? "up" : value < 0 ? "down" : "flat";
  const color = tone === "up" ? "text-up" : tone === "down" ? "text-down" : "text-chalk-faint";
  const Icon = tone === "up" ? ArrowUpRight : tone === "down" ? ArrowDownRight : Minus;
  const sz = size === "lg" ? "text-2xl" : size === "sm" ? "text-xs" : "text-sm";
  const ic = size === "lg" ? 18 : size === "sm" ? 11 : 13;

  return (
    <span className={`inline-flex items-center gap-1 num font-semibold ${sz} ${color}`}>
      {showIcon && <Icon size={ic} strokeWidth={2.5} />}
      {value == null ? "—" : format(value)}
    </span>
  );
}

/* ----------------------------------------------------------- Stat tile */

export function Stat({
  label, value, delta, hint, accent = false,
}: {
  label: React.ReactNode; value: React.ReactNode;
  delta?: React.ReactNode; hint?: React.ReactNode; accent?: boolean;
}) {
  return (
    <div className={`px-5 py-4 rounded-xl border transition-colors duration-300
      ${accent ? "border-brass/35 bg-brass-wash" : "border-ink-600 bg-ink-800/60 hover:border-ink-500"}`}>
      <div className="label mb-2">{label}</div>
      <div className="flex items-baseline gap-2 flex-wrap">
        <div className={`num text-xl font-semibold ${accent ? "text-brass-bright" : "text-chalk"}`}>
          {value}
        </div>
        {delta}
      </div>
      {hint && <div className="mt-1.5 text-[11px] text-chalk-dim leading-snug">{hint}</div>}
    </div>
  );
}

/* ----------------------------------------------------------------- Chip */

export function Chip({
  children, tone = "neutral", className = "",
}: { children: React.ReactNode; tone?: "neutral" | "brass" | "up" | "down"; className?: string }) {
  const tones = {
    neutral: "bg-ink-700 text-chalk-soft border-ink-600",
    brass: "bg-brass-wash text-brass border-brass/30",
    up: "bg-up-wash text-up border-up/30",
    down: "bg-down-wash text-down border-down/30",
  } as const;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border
      font-mono text-[10px] font-semibold uppercase tracking-wider ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

/* ------------------------------------------------------------- Skeleton */

export const Skeleton = ({ className = "", ...rest }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={`skeleton ${className}`} {...rest} />
);

export function SkeletonPanel({ rows = 4, className = "" }: { rows?: number; className?: string }) {
  return (
    <Panel className={`p-5 ${className}`}>
      <Skeleton className="h-3 w-28 mb-5" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-4" style={{ width: `${92 - i * 11}%` } as React.CSSProperties} />
        ))}
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------ Sparkline */

/** Dependency-free inline sparkline with an emphasised endpoint. */
export function Sparkline({
  data, width = 92, height = 26, tone,
}: { data: number[]; width?: number; height?: number; tone?: "up" | "down" }) {
  if (!data || data.length < 2) return <div style={{ width, height }} />;
  const min = Math.min(...data), max = Math.max(...data);
  const span = max - min || 1;
  const stepX = width / (data.length - 1);
  const pad = 3;
  const y = (v: number) => pad + (height - pad * 2) * (1 - (v - min) / span);
  const pts = data.map((v, i) => `${(i * stepX).toFixed(2)},${y(v).toFixed(2)}`);
  const d = `M ${pts.join(" L ")}`;
  const dir = tone ?? (data[data.length - 1] >= data[0] ? "up" : "down");
  const stroke = dir === "up" ? "#3FB98C" : "#E5604D";
  const id = `sg-${dir}-${width}-${data.length}`;

  return (
    <svg width={width} height={height} className="overflow-visible shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.30" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L ${width},${height} L 0,${height} Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={width} cy={y(data[data.length - 1])} r="2.2" fill={stroke} />
    </svg>
  );
}

/* ------------------------------------------------------------ Rank meter */

/** Where a stock sits in the universe. Fills on mount. */
export function RankMeter({
  rank, universe, decile,
}: { rank: number; universe: number; decile: number }) {
  const [w, setW] = useState(0);
  const pctile = 1 - (rank - 1) / Math.max(1, universe - 1);
  useEffect(() => {
    const t = setTimeout(() => setW(pctile * 100), 90);
    return () => clearTimeout(t);
  }, [pctile]);

  const strong = decile >= 8;
  const weak = decile <= 3;
  const bar = strong ? "bg-up" : weak ? "bg-down" : "bg-brass";

  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="num text-lg font-semibold text-chalk">
          #{rank}<span className="text-chalk-dim text-xs font-normal"> / {universe}</span>
        </span>
        <Chip tone={strong ? "up" : weak ? "down" : "brass"}>Decile {decile}</Chip>
      </div>
      <div className="h-1.5 rounded-full bg-ink-700 overflow-hidden">
        <div className={`h-full rounded-full ${bar} transition-[width] duration-[900ms] ease-out`}
             style={{ width: `${w}%` }} />
      </div>
      <div className="flex justify-between mt-1.5 text-[10px] text-chalk-dim font-mono">
        <span>WEAKEST</span><span>STRONGEST</span>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- Empty */

export function Empty({
  icon: Icon, title, body, action,
}: { icon: React.ElementType; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-14">
      <div className="w-11 h-11 rounded-xl bg-ink-700 border border-ink-600 grid place-items-center mb-4">
        <Icon size={18} className="text-chalk-faint" />
      </div>
      <p className="text-sm font-semibold text-chalk mb-1">{title}</p>
      {body && <p className="text-xs text-chalk-faint max-w-sm leading-relaxed">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------ Live dot */

export const LiveDot = ({ label }: { label: string }) => (
  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-chalk-faint">
    <span className="w-1.5 h-1.5 rounded-full bg-up animate-pulse-dot" />
    {label}
  </span>
);
