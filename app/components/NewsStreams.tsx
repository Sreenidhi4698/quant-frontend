"use client";

import React, { useState } from "react";
import { Building2, ExternalLink, FileText, Globe, Info, Layers, Newspaper } from "lucide-react";
import type { Filing, NewsStreams as NS, NewsItem } from "../lib/api";
import { Chip, Empty, Panel, PanelHead, Skeleton } from "./ui";
import { tone as toneWord } from "../lib/words";

type StreamKey = "company" | "filings" | "sector_news" | "world";

const STREAMS: { key: StreamKey; label: string; icon: React.ElementType; blurb: string }[] = [
  { key: "company", label: "Company", icon: Building2,
    blurb: "Headlines that name this company." },
  { key: "filings", label: "Official", icon: FileText,
    blurb: "What the company itself told the stock exchange." },
  { key: "sector_news", label: "Industry", icon: Layers,
    blurb: "News about this whole industry." },
  { key: "world", label: "World", icon: Globe,
    blurb: "" },
];

function toneOf(s: number | null | undefined) {
  if (s == null) return "neutral" as const;
  return s > 0.15 ? ("up" as const) : s < -0.15 ? ("down" as const) : ("neutral" as const);
}

const day = (iso?: string) => iso
  ? new Date(iso.replace(" ", "T")).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
  : "";

/** An announcement, worded like a headline so one list style serves both. */
const asItem = (f: Filing): NewsItem => ({
  title: f.summary || f.subject, publisher: f.summary ? f.subject : "NSE", url: f.url ?? "", published_at: f.filed_at,
});

function Article({ n }: { n: NewsItem }) {
  return (
    <li>
      <a href={n.url} target="_blank" rel="noopener noreferrer"
         className="group flex items-start gap-3 px-5 py-3 hover:bg-ink-700/45 transition-colors">
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-2 flex-wrap mb-1">
            {n.topic_label && <Chip tone="brass">{n.topic_label}</Chip>}
            <span className="text-[12px] text-chalk-dim">
              {[n.publisher, day(n.published_at)].filter(Boolean).join(" · ") || "—"}
            </span>
          </span>
          <span className="block text-[14px] text-chalk-soft group-hover:text-chalk
                           transition-colors leading-snug">
            {n.publisher && n.title.endsWith(` - ${n.publisher}`)
              ? n.title.slice(0, -n.publisher.length - 3) : n.title}
          </span>
        </span>
        {n.sentiment != null && (
          <Chip tone={toneOf(n.sentiment)}>
            {toneWord(n.sentiment)}
          </Chip>
        )}
        <ExternalLink size={12}
          className="text-chalk-dim group-hover:text-brass transition-colors mt-0.5 shrink-0" />
      </a>
    </li>
  );
}

export default function NewsStreamsPanel({ data }: { data: NS | null }) {
  const [tab, setTab] = useState<StreamKey>("company");

  if (!data) {
    return (
      <Panel className="overflow-hidden">
        <PanelHead icon={Newspaper} title="Latest news" />
        <div className="p-5 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}
        </div>
      </Panel>
    );
  }

  const active = STREAMS.find((s) => s.key === tab)!;
  const items = tab === "filings" ? (data.filings ?? []).map(asItem) : data[tab] ?? [];

  return (
    <Panel className="overflow-hidden">
      <PanelHead icon={Newspaper} title="Latest news" right={
        <div className="flex bg-ink-900 border border-ink-600 rounded-lg p-0.5">
          {STREAMS.map(({ key, label, icon: Icon }) => {
            const count = (data[key] ?? []).length;
            return (
              <button key={key} onClick={() => setTab(key)}
                className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md
                  text-[12px] font-semibold
                  transition-colors ${tab === key
                    ? "bg-brass text-ink"
                    : "text-chalk-faint hover:text-chalk"}`}>
                <Icon size={11} className="hidden sm:block" />
                {label}
                <span className={`hidden sm:inline ${tab === key ? "text-ink/70" : "text-chalk-dim"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      } />

      {items.length ? (
        <ul className="divide-y divide-ink-600">
          {items.map((n, i) => <Article key={`${tab}-${i}`} n={n} />)}
        </ul>
      ) : (
        <Empty icon={active.icon} title={`No ${active.label.toLowerCase()} news stored`}
          body={tab === "company"
            ? "Every stock is checked each evening. Nothing worth showing was found lately."
            : "This is checked each evening."} />
      )}

      <div className="px-5 py-3 border-t border-ink-600 flex items-start gap-2">
        <Info size={11} className="text-chalk-dim mt-0.5 shrink-0" />
        <p className="text-[12px] text-chalk-dim leading-relaxed">
          {active.blurb}{" "}
          {tab === "world" ? "World news that can move share prices." : tab === "filings" ? ""
            : "A computer labels each headline good, bad or neutral by its wording, and sometimes gets it wrong."}
        </p>
      </div>
    </Panel>
  );
}
