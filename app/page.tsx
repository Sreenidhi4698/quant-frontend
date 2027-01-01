"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight, Briefcase, ChevronRight, Flame, Gauge, Info, Lock, Target, TrendingUp,
} from "lucide-react";
import {
  api, compactInr, pct, WriteKeyError, type NextDayRecord, type PortfolioSummary, type Pick,
  type Scorecard,
} from "./lib/api";
import {
  Chip, CountUp, Delta, Empty, LiveDot, Panel, PanelHead, Skeleton, SkeletonPanel, Stat,
} from "./components/ui";
import Term from "./components/Term";
import { NextDayRecordPanel } from "./components/NextDay";

export default function Overview() {
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [horizon, setHorizon] = useState<7 | 30>(30);
  const [card, setCard] = useState<Scorecard | null>(null);
  const [pf, setPf] = useState<PortfolioSummary | null>(null);
  const [pfLocked, setPfLocked] = useState(false);
  const [ranges, setRanges] = useState<NextDayRecord | null>(null);

  useEffect(() => {
    setPicks(null);
    api.rankings(horizon, 8).then((r) => setPicks(r.picks)).catch(() => setPicks([]));
  }, [horizon]);

  useEffect(() => {
    api.scorecard().then(setCard).catch(() => setCard({ status: "no_data" }));
    api.nextDayRecord().then(setRanges).catch(() => setRanges(null));
    api.portfolioSummary().then(setPf).catch((e) => setPfLocked(e instanceof WriteKeyError));
  }, []);

  const live = card?.status === "ok" ? card.horizons?.[String(horizon)] : undefined;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-[1400px] mx-auto">

      {/* Hero */}
      <section className="relative mb-9">
        <div className="absolute inset-0 grid-lines opacity-40 pointer-events-none -z-10" />
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="animate-fade-up">
            <div className="flex items-center gap-2.5 mb-3">
              <LiveDot label="Signal live" />
              <Chip tone="brass">momentum-v1</Chip>
            </div>
            <h1 className="text-3xl sm:text-[2.6rem] font-extrabold tracking-tight text-chalk leading-[1.08]">
              Today&apos;s strongest names
            </h1>
            <p className="mt-2.5 text-sm text-chalk-soft max-w-xl leading-relaxed">
              Ranked across the NSE universe by a momentum factor chosen on out-of-sample
              evidence — not by the model it replaced.
            </p>
          </div>

          <div className="flex bg-ink-900 border border-ink-600 rounded-xl p-1 animate-fade-up">
            {([7, 30] as const).map((h) => (
              <button key={h} onClick={() => setHorizon(h)}
                className={`px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all duration-200
                  ${horizon === h ? "bg-brass text-ink shadow-lg shadow-brass/10" : "text-chalk-faint hover:text-chalk"}`}>
                {h} DAY
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Stat strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8 stagger">
        <Stat
          accent
          label={<Term k="decile">{`${horizon}-day decile 10`}</Term>}
          value={picks?.[0]?.mean_return != null
            ? <CountUp value={picks[0].mean_return * 100} format={(n) => `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`} />
            : <Skeleton className="h-6 w-20" />}
          hint="What top-decile names historically returned"
        />
        <Stat
          label={<Term k="hitRate">Hit rate</Term>}
          value={picks?.[0]?.hit_rate != null
            ? <CountUp value={picks[0].hit_rate * 100} format={(n) => `${n.toFixed(1)}%`} />
            : <Skeleton className="h-6 w-16" />}
          hint="Share of those that ended positive"
        />
        <Stat
          label={<Term k="universe">Universe</Term>}
          value={picks?.[0]?.universe != null
            ? <CountUp value={picks[0].universe} format={(n) => Math.round(n).toString()} />
            : <Skeleton className="h-6 w-14" />}
          hint="Names ranked on the latest bar"
        />
        <Stat
          label="Live calls scored"
          value={live ? <CountUp value={live.n_resolved} format={(n) => Math.round(n).toLocaleString()} /> : "—"}
          hint={live ? `Rank IC ${live.rank_ic?.toFixed(4) ?? "—"}` : "Awaiting maturity"}
        />
      </section>

      <div className="grid lg:grid-cols-3 gap-5">

        {/* Shortlist */}
        <Panel className="lg:col-span-2 overflow-hidden animate-fade-up">
          <PanelHead
            icon={Flame}
            title={`Top ranked · ${horizon}-day`}
            right={
              <Link href="/screener"
                className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider
                           text-chalk-faint hover:text-brass transition-colors">
                Full screener <ChevronRight size={12} />
              </Link>
            }
          />
          {picks === null ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12" />)}
            </div>
          ) : picks.length === 0 ? (
            <Empty icon={Target} title="No rankings yet"
              body="Run the ranking stage to populate the shortlist: py -3.13 run_pipeline.py --only rank" />
          ) : (
            <ul className="divide-y divide-ink-600">
              {picks.map((p, i) => (
                <li key={p.ticker} style={{ animationDelay: `${i * 45}ms` }} className="animate-fade-up">
                  {/* prefetch off: /stock/[ticker] is a dynamic route, so every link
                      in view triggers a server render and a round of API calls before
                      anyone clicks anything. Eight rows meant eight of them per page
                      load, against a database billed per request. */}
                  <Link href={`/stock/${encodeURIComponent(p.ticker)}`} prefetch={false}
                    className="group flex items-center gap-4 px-5 py-3.5 hover:bg-ink-700/45 transition-colors">
                    <span className="num text-xs font-bold text-chalk-dim w-6 shrink-0
                                     group-hover:text-brass transition-colors">
                      {p.rank_pos}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-chalk">
                          {p.ticker.replace(".NS", "")}
                        </span>
                        <Chip tone={p.decile >= 9 ? "up" : "neutral"}>D{p.decile}</Chip>
                      </span>
                      <span className="block text-[11px] text-chalk-dim truncate mt-0.5">
                        {p.company_name || p.sector || "—"}
                      </span>
                    </span>
                    <span className="hidden sm:block text-[11px] text-chalk-faint truncate max-w-[150px]">
                      {p.sector}
                    </span>
                    <span className="text-right shrink-0">
                      <Delta value={p.mean_return} format={(n) => pct(n)} size="sm" showIcon={false} />
                      <span className="block text-[10px] text-chalk-dim font-mono mt-0.5">
                        <Term k="histReturn">hist. mean</Term>
                      </span>
                    </span>
                    <ArrowUpRight size={14}
                      className="text-chalk-dim group-hover:text-brass group-hover:translate-x-0.5
                                 group-hover:-translate-y-0.5 transition-all shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="px-5 py-3 border-t border-ink-600 flex items-start gap-2">
            <Info size={11} className="text-chalk-dim mt-0.5 shrink-0" />
            <p className="text-[10px] text-chalk-dim leading-relaxed">
              Returns are what stocks in each decile <em>historically</em> produced over this
              horizon — a distribution, not a forecast for the individual name.
            </p>
          </div>
        </Panel>

        <div className="space-y-5">
          <NextDayRecordPanel data={ranges} />

          {/* Portfolio glance */}
          <Panel className="overflow-hidden animate-fade-up">
            <PanelHead icon={Briefcase} title="Your portfolio" right={
              <Link href="/portfolio" className="text-chalk-faint hover:text-brass transition-colors">
                <ChevronRight size={14} />
              </Link>
            } />
            {pf && pf.open_positions > 0 ? (
              <div className="p-5 space-y-4">
                <div>
                  <div className="label mb-1.5">Market value</div>
                  <div className="text-2xl font-bold text-chalk">
                    <CountUp value={pf.market_value} format={(n) => compactInr(n)} />
                  </div>
                  <div className="mt-1.5">
                    <Delta value={pf.unrealised_pct} format={(n) => pct(n)} />
                    <span className="text-[11px] text-chalk-dim ml-2 num">
                      {compactInr(pf.unrealised_pnl)} unrealised
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-3 hairline">
                  <div>
                    <div className="label mb-1">Invested</div>
                    <div className="num text-sm text-chalk-soft">{compactInr(pf.invested_capital)}</div>
                  </div>
                  <div>
                    <div className="label mb-1">Positions</div>
                    <div className="num text-sm text-chalk-soft">{pf.open_positions}</div>
                  </div>
                </div>
              </div>
            ) : (
              <Empty icon={pfLocked ? Lock : Briefcase}
                title={pfLocked ? "Private" : "Nothing tracked yet"}
                body={pfLocked
                  ? "Holdings are only shown to the owner. Open the portfolio to enter your key."
                  : "Record a buy and this fills with live cost basis, P&L and tax lots."}
                action={
                  <Link href="/portfolio"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brass text-ink
                               text-xs font-bold hover:bg-brass-bright transition-colors">
                    Open portfolio <ChevronRight size={13} />
                  </Link>
                } />
            )}
          </Panel>

          {/* Track record */}
          <Panel className="overflow-hidden animate-fade-up">
            <PanelHead icon={Gauge} title="Live track record" />
            {live ? (
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="label mb-1.5"><Term k="hitRate">Hit rate</Term></div>
                    <div className="num text-xl font-bold text-chalk">
                      {(live.hit_rate * 100).toFixed(1)}%
                    </div>
                    <div className="text-[10px] text-chalk-dim mt-0.5">coin flip = 50%</div>
                  </div>
                  <div>
                    <div className="label mb-1.5"><Term k="rankIC">Rank IC</Term></div>
                    <div className={`num text-xl font-bold ${(live.rank_ic ?? 0) > 0.02 ? "text-up" : "text-chalk"}`}>
                      {live.rank_ic?.toFixed(4) ?? "—"}
                    </div>
                    <div className="text-[10px] text-chalk-dim mt-0.5">&gt;0.02 is real</div>
                  </div>
                </div>
                <div className="pt-3 hairline text-[11px] text-chalk-faint leading-relaxed">
                  {live.n_resolved.toLocaleString()} predictions scored after their horizon
                  matured. Nothing here is in-sample.
                </div>
              </div>
            ) : (
              <Empty icon={Gauge} title="No matured calls yet"
                body="Predictions are logged when made and scored only once their horizon has actually passed. First 7-day results land about nine days after the first run." />
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
