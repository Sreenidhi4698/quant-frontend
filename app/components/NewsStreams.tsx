"use client";

import React, { useState } from "react";
import { Building2, ExternalLink, FileText, Globe, Info, Layers, Newspaper } from "lucide-react";
import type { Filing, NewsStreams as NS, NewsItem } from "../lib/api";
import { Chip, Empty, Panel, PanelHead, Skeleton } from "./ui";

type StreamKey = "company" | "filings" | "sector_news" | "world";

const STREAMS: { key: StreamKey; label: string; icon: React.ElementType; blurb: string }[] = [
  { key: "company", label: "Company", icon: Building2,
    blurb: "Headlines naming this company." },
  { key: "filings", label: "Official", icon: FileText,
    blurb: "Announcements the company made to the stock exchange (NSE)." },
  { key: "sector_news", label: "Sector", icon: Layers,
    blurb: "Shared across every stock in this sector." },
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
            <span className="text-[10px] text-chalk-dim">
              {[n.publisher, day(n.published_at)].filter(Boolean).join(" · ") || "—"}
            </span>
          </span>
          <span className="block text-[12.5px] text-chalk-soft group-hover:text-chalk
                           transition-colors leading-snug">
            {n.title}
          </span>
        </span>
        {n.sentiment != null && (
          <Chip tone={toneOf(n.sentiment)}>
            {n.sentiment > 0 ? "+" : ""}{n.sentiment.toFixed(2)}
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
        <PanelHead icon={Newspaper} title="News" />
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
      <PanelHead icon={Newspaper} title="News" right={
        <div className="flex bg-ink-900 border border-ink-600 rounded-lg p-0.5">
          {STREAMS.map(({ key, label, icon: Icon }) => {
            const count = (data[key] ?? []).length;
            return (
              <button key={key} onClick={() => setTab(key)}
                className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md
                  font-mono text-[10px] font-semibold uppercase tracking-wider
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
        <p className="text-[10px] text-chalk-dim leading-relaxed">
          {active.blurb}{" "}
          {tab === "world" && data.relevant_topics?.length
            ? `Topics: ${data.relevant_topics.join(", ")}. ` : ""}
          {tab === "world" ? data.note : tab === "filings" ? ""
            : "Tone is the mood of the headline, not a price forecast."}
        </p>
      </div>
    </Panel>
  );
}
