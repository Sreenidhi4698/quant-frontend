"use client";

import React from "react";
import { CircleAlert, CircleCheck, Info, Scale, Target } from "lucide-react";
import { inr, pct, type ExitReview as ER } from "../lib/api";
import { Chip, Empty, Panel, PanelHead, Skeleton } from "./ui";
import Term from "./Term";

const VERDICT = {
  EXIT: { label: "Sell", tone: "down" as const, icon: Target,
          ring: "border-down/40 bg-down-wash" },
  WARN: { label: "Watch", tone: "brass" as const, icon: CircleAlert,
          ring: "border-brass/35 bg-brass-wash" },
  HOLD: { label: "Hold", tone: "up" as const, icon: CircleCheck,
          ring: "border-ink-600 bg-ink-800/60" },
};

export default function ExitReviewPanel({ data }: { data: ER | null }) {
  if (!data) {
    return (
      <Panel className="overflow-hidden">
        <PanelHead icon={Target} title="Exit review" />
        <div className="p-5 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
        </div>
      </Panel>
    );
  }

  if (!data.positions?.length) {
    return (
      <Panel className="overflow-hidden">
        <PanelHead icon={Target} title="Exit review" />
        <Empty icon={Target} title="Nothing to review"
          body="Record a holding and the exit rules run against it every day — trailing stop, profit target, thesis decay, and the tax boundary." />
      </Panel>
    );
  }

  const toSell = data.positions.filter((p) => p.verdict === "EXIT").length;

  return (
    <Panel className="overflow-hidden">
      <PanelHead icon={Target} title="Exit review" right={
        toSell > 0
          ? <Chip tone="down">{toSell} triggered</Chip>
          : <Chip tone="up">all clear</Chip>
      } />

      <ul className="divide-y divide-ink-600">
        {data.positions.map((p) => {
          const v = VERDICT[p.verdict];
          const Icon = v.icon;
          return (
            <li key={p.ticker} className="px-5 py-4 animate-fade-up">
              <div className="flex items-start justify-between gap-3 mb-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-7 h-7 rounded-lg border grid place-items-center shrink-0 ${v.ring}`}>
                    <Icon size={13} className={
                      p.verdict === "EXIT" ? "text-down"
                      : p.verdict === "WARN" ? "text-brass" : "text-up"} />
                  </span>
                  <span className="min-w-0">
                    <span className="font-mono text-[14px] font-bold text-chalk block truncate">
                      {p.ticker.replace(".NS", "")}
                    </span>
                    <span className="text-[12px] text-chalk-dim">
                      held {p.held_days}d · decile {p.decile ?? "—"}
                    </span>
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <Chip tone={v.tone}>{v.label}</Chip>
                  <span className={`block num text-[13px] font-semibold mt-1
                    ${p.gain_pct >= 0 ? "text-up" : "text-down"}`}>
                    {pct(p.gain_pct)}
                  </span>
                </div>
              </div>

              {p.signals.length > 0 && (
                <ul className="space-y-1 mb-2">
                  {p.signals.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-[13px] leading-snug">
                      <span className={`font-mono text-[11px] font-bold uppercase mt-0.5 shrink-0
                        ${s.severity === "EXIT" ? "text-down" : "text-brass"}`}>
                        {s.severity}
                      </span>
                      <span className="text-chalk-soft">
                        <span className="font-semibold">{s.rule}</span> — {s.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {p.tax_note && (
                <div className="flex items-start gap-2 px-2.5 py-2 rounded-lg
                                bg-ink-900 border border-ink-600">
                  <Scale size={11} className="text-brass mt-0.5 shrink-0" />
                  <p className="text-[12px] text-chalk-soft leading-relaxed">{p.tax_note}</p>
                </div>
              )}

              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-chalk-dim num">
                <span><Term k="costBasis">cost</Term> {inr(p.entry_price)}</span>
                <span>now {inr(p.last_price)}</span>
                <span>peak {inr(p.peak)}</span>
                <span><Term k="trailingStop">stop</Term> {inr(p.trailing_stop_at)}</span>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="px-5 py-3 border-t border-ink-600 flex items-start gap-2">
        <Info size={11} className="text-chalk-dim mt-0.5 shrink-0" />
        <p className="text-[12px] text-chalk-dim leading-relaxed">{data.note}</p>
      </div>
    </Panel>
  );
}
