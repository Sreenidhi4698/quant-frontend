"use client";

import React from "react";
import { CircleAlert, CircleCheck, Info, Sparkles } from "lucide-react";
import type { ThesisResponse } from "../lib/api";
import { Chip, Empty, Panel, PanelHead, Skeleton } from "./ui";
import { plain } from "../lib/words";
import Term from "./Term";

const VERDICT_TONE: Record<string, "up" | "brass" | "down" | "neutral"> = {
  strong: "up", constructive: "up", mixed: "brass", weak: "down",
};

const VERDICT: Record<string, string> = {
  strong: "Strong", constructive: "Good", mixed: "Mixed", weak: "Weak",
};
const PILLAR: Record<string, string> = {
  momentum: "Has the price been rising?", valuation: "Is it cheap or expensive?",
  quality: "Is it a healthy business?", growth: "Is it growing?", risk: "How risky is it?",
};

const PILLAR_ORDER = ["momentum", "valuation", "quality", "growth", "risk"];

function ScoreBar({ score }: { score: number | null }) {
  if (score === null) {
    return <span className="num text-[12px] text-chalk-dim">no score</span>;
  }
  // Score runs -1..+1; render it as a bar growing out from the centre so
  // "against the case" and "for the case" are visually distinct, not just signed.
  const pctW = Math.abs(score) * 50;
  const positive = score >= 0;
  return (
    <div className="flex items-center gap-2 w-full max-w-[170px]">
      <div className="relative flex-1 h-1.5 rounded-full bg-ink-700 overflow-hidden">
        <div className="absolute inset-y-0 left-1/2 w-px bg-ink-500" />
        <div
          className={`absolute inset-y-0 origin-left animate-bar-grow rounded-full
            ${positive ? "bg-up left-1/2" : "bg-down right-1/2"}`}
          style={{ width: `${pctW}%` }}
        />
      </div>
      <span className={`num text-[12px] font-semibold w-11 text-right shrink-0
        ${positive ? "text-up" : "text-down"}`}>
        {score >= 0 ? "+" : ""}{score.toFixed(2)}
      </span>
    </div>
  );
}

export default function ThesisPanel({
  data, check,
}: {
  data: ThesisResponse | null;
  check?: { broken_count: number; checks: { text: string; broken: boolean }[] } | null;
}) {
  if (!data) {
    return (
      <Panel className="overflow-hidden">
        <PanelHead icon={Sparkles} title="How does this company look?" />
        <div className="p-5 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}
        </div>
      </Panel>
    );
  }

  if (!data.available || !data.thesis) {
    return (
      <Panel className="overflow-hidden">
        <PanelHead icon={Sparkles} title="How does this company look?" />
        <Empty icon={Sparkles} title="Not enough information yet"
          body={"We only do this for companies with enough price history and published accounts."} />
      </Panel>
    );
  }

  const t = data.thesis;
  const pillars = PILLAR_ORDER.filter((k) => t.pillars[k]);

  return (
    <Panel className="overflow-hidden">
      <PanelHead icon={Sparkles} title="How does this company look?" right={
        <div className="flex items-center gap-2">
          <Chip tone={VERDICT_TONE[t.verdict] ?? "neutral"}>{VERDICT[t.verdict] ?? t.verdict}</Chip>
          <span className={`num text-xs font-bold
            ${t.score >= 0 ? "text-up" : "text-down"}`}>
            {t.score >= 0 ? "+" : ""}{t.score.toFixed(2)}
          </span>
        </div>
      } />

      {data.narrative && (
        <div className="px-5 py-4 border-b border-ink-600">
          <p className="text-[14px] text-chalk-soft leading-relaxed">{data.narrative}</p>
        </div>
      )}

      <div className="p-5 space-y-4">
        {pillars.map((key) => {
          const p = t.pillars[key];
          return (
            <div key={key}>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 mb-2">
                <span className="flex items-center gap-2">
                  <span className="label">
                    {PILLAR[key] ?? key}
                  </span>
                  {p.validated
                    ? <Chip tone="up"><Term k="tested">Tested</Term></Chip>
                    : <Chip tone="neutral"><Term k="contextOnly">Background</Term></Chip>}
                </span>
                <ScoreBar score={p.score} />
              </div>
              <ul className="space-y-1 pl-0.5">
                {p.evidence.map((e, i) => (
                  <li key={i} className="flex gap-2 text-[13px] text-chalk-soft leading-snug">
                    <span className="text-chalk-dim shrink-0">·</span>
                    <span>{plain(e)}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Falsifiers — the half that makes this monitorable rather than a story */}
      <div className="px-5 py-4 border-t border-ink-600">
        <div className="flex items-center justify-between mb-2.5">
          <h4 className="label"><Term k="falsifier">Signs that this has changed</Term></h4>
          {check && (
            <Chip tone={check.broken_count > 0 ? "down" : "up"}>
              {check.broken_count > 0
                ? `${check.broken_count} happened`
                : "None so far"}
            </Chip>
          )}
        </div>
        <ul className="space-y-1.5">
          {t.falsifiers.map((f, i) => {
            const state = check?.checks?.[i];
            const broken = state?.broken;
            return (
              <li key={i} className="flex gap-2 text-[13px] leading-snug">
                {broken
                  ? <CircleAlert size={11} className="text-down mt-0.5 shrink-0" />
                  : <CircleCheck size={11} className="text-chalk-dim mt-0.5 shrink-0" />}
                <span className={broken ? "text-down font-medium" : "text-chalk-soft"}>
                  {plain(f.text)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="px-5 py-3 border-t border-ink-600 flex items-start gap-2">
        <Info size={11} className="text-chalk-dim mt-0.5 shrink-0" />
        <p className="text-[12px] text-chalk-dim leading-relaxed">Only &ldquo;Has the price been rising?&rdquo; has been tested, and it helps just a little. The rest is background to help you think.</p>
      </div>
    </Panel>
  );
}
