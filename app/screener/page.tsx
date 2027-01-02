"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, Target } from "lucide-react";
import { api, pct, type Pick } from "../lib/api";
import { Chip, Delta, Empty, Panel, Skeleton } from "../components/ui";
import { DecileChart } from "../components/charts";
import Term from "../components/Term";

export default function Screener() {
  const [horizon, setHorizon] = useState<7 | 30>(30);
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [sector, setSector] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    setPicks(null);
    api.rankings(horizon, 100).then((r) => setPicks(r.picks)).catch(() => setPicks([]));
  }, [horizon]);

  const sectors = useMemo(
    () => Array.from(new Set((picks ?? []).map((p) => p.sector).filter(Boolean))).sort() as string[],
    [picks]
  );

  const rows = useMemo(() => {
    let r = picks ?? [];
    if (sector) r = r.filter((p) => p.sector === sector);
    if (q.trim()) {
      const t = q.trim().toUpperCase();
      r = r.filter((p) =>
        p.ticker.includes(t) || (p.company_name ?? "").toUpperCase().includes(t));
    }
    return r;
  }, [picks, sector, q]);

  // Sector concentration is worth surfacing: momentum piles into whatever has
  // been running, and a naive top-20 can quietly be a one-sector bet.
  const concentration = useMemo(() => {
    const top = (picks ?? []).slice(0, 20);
    const counts = new Map<string, number>();
    for (const p of top) counts.set(p.sector ?? "—", (counts.get(p.sector ?? "—") ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [picks]);

  const deciles = useMemo(() => {
    const m = new Map<number, number>();
    for (const p of picks ?? []) if (p.mean_return != null) m.set(p.decile, p.mean_return);
    return [...m.entries()].sort((a, b) => a[0] - b[0])
      .map(([decile, mean_return]) => ({ decile, mean_return }));
  }, [picks]);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-[1400px] mx-auto">
      <header className="mb-7 animate-fade-up">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-chalk">All stocks</h1>
        <p className="mt-2 text-sm text-chalk-soft max-w-2xl leading-relaxed">
          The 100 companies whose prices have risen most steadily over the past year, strongest
          first. Shares like these have gone on rising slightly more often than others. To find any
          other company, use the search box at the top.
        </p>
      </header>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 mb-5 animate-fade-up">
        <div className="flex bg-ink-900 border border-ink-600 rounded-xl p-1">
          {([7, 30] as const).map((h) => (
            <button key={h} onClick={() => setHorizon(h)}
              className={`px-4 py-1.5 rounded-lg font-mono text-xs font-semibold transition-all
                ${horizon === h ? "bg-brass text-ink" : "text-chalk-faint hover:text-chalk"}`}>
              Next {h} days
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 h-9 px-3 rounded-xl border border-ink-600
                        bg-ink-800/70 focus-within:border-brass/50 transition-colors">
          <Search size={13} className="text-chalk-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a company"
            aria-label="Filter results"
            className="bg-transparent outline-none text-xs text-chalk placeholder:text-chalk-dim w-28" />
        </div>

        <select value={sector} onChange={(e) => setSector(e.target.value)}
          aria-label="Filter by sector"
          className="h-9 px-3 rounded-xl border border-ink-600 bg-ink-800/70 text-xs text-chalk
                     outline-none focus:border-brass/50 transition-colors max-w-[220px]">
          <option value="">All industries</option>
          {sectors.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        <span className="num text-xs text-chalk-dim ml-auto">
          {rows.length} {rows.length === 1 ? "company" : "companies"}
        </span>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <Panel className="lg:col-span-2 overflow-hidden animate-fade-up">
          {picks === null ? (
            <div className="p-5 space-y-2.5">
              {Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-9" />)}
            </div>
          ) : rows.length === 0 ? (
            <Empty icon={Target} title="Nothing matches"
              body={picks.length === 0
                ? "The list is made each evening. Please check back later."
                : "Try clearing the industry or the search text."} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink-600">
                    {([["#", null], ["Company", null], ["Industry", null],
                       ["Group", "decile"], [`After ${horizon} days`, "histReturn"],
                       ["How many rose", "roseShare"]] as const).map(([h, k], i) => (
                      <th key={h} className={`label px-4 py-3 ${i > 2 ? "text-right" : "text-left"}`}>
                        {k ? <Term k={k}>{h}</Term> : h}
                      </th>
                    ))}
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-600">
                  {rows.map((p) => (
                    <tr key={p.ticker} className="group hover:bg-ink-700/45 transition-colors">
                      <td className="px-4 py-2.5 num text-xs text-chalk-dim">{p.rank_pos}</td>
                      <td className="px-4 py-2.5">
                        {/* prefetch off -- see the note in app/page.tsx. The screener
                            lists far more rows, so it matters more here. */}
                        <Link href={`/stock/${encodeURIComponent(p.ticker)}`} prefetch={false}
                          className="text-[14px] font-semibold text-chalk hover:text-brass transition-colors">
                          {p.company_name ?? p.ticker.replace(".NS", "")}
                        </Link>
                        <div className="text-[12px] text-chalk-dim">
                          {p.ticker.replace(".NS", "")}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-[13px] text-chalk-faint truncate max-w-[170px]">
                        {p.sector}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Chip tone={p.decile >= 9 ? "up" : p.decile <= 3 ? "down" : "neutral"}>
                          {p.decile} of 10
                        </Chip>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Delta value={p.mean_return} format={(n) => pct(n)} size="sm" showIcon={false} />
                      </td>
                      <td className="px-4 py-2.5 text-right num text-xs text-chalk-soft">
                        {p.hit_rate != null ? `${(p.hit_rate * 100).toFixed(0)} in 100` : "—"}
                      </td>
                      <td className="pr-3">
                        <Link href={`/stock/${encodeURIComponent(p.ticker)}`} prefetch={false}
                              aria-label={`Open ${p.ticker}`}>
                          <ArrowUpRight size={13}
                            className="text-chalk-dim group-hover:text-brass transition-colors" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div className="space-y-5">
          <Panel className="p-5 animate-fade-up">
            <h3 className="text-base font-bold text-chalk mb-3">Does the order mean anything?</h3>
            {deciles.length > 1
              ? <DecileChart deciles={deciles} />
              : <Skeleton className="h-[150px]" />}
            <p className="mt-3 text-[12px] text-chalk-dim leading-relaxed">
              We split all companies into ten <Term k="decile">groups</Term>. Each bar is what one
              group gained on average over the next {horizon} trading days, in the past. Single
              companies can do very differently.
            </p>
          </Panel>

          <Panel className="p-5 animate-fade-up">
            <h3 className="text-base font-bold text-chalk mb-3">Where the top 20 come from</h3>
            {concentration.length === 0 ? <Skeleton className="h-24" /> : (
              <div className="space-y-2.5">
                {concentration.map(([s, n]) => (
                  <div key={s}>
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="text-[13px] text-chalk-soft truncate pr-2">{s}</span>
                      <span className="num text-[12px] text-chalk-faint">{n}</span>
                    </div>
                    <div className="h-1.5 bg-ink-700 rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-brass origin-left animate-bar-grow"
                           style={{ width: `${(n / 20) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-4 text-[12px] text-chalk-dim leading-relaxed">
              If many come from one industry, they can all fall together when that industry has a
              bad week.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
