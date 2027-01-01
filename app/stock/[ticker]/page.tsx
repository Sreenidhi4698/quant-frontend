"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Activity, ArrowLeft, CircleAlert, ExternalLink, Gauge, Info,
  Newspaper, Sparkles, Target, TrendingUp,
} from "lucide-react";
import {
  api, inr, pct,
  type AssetData, type Fundamentals, type Scorecard,
  type NewsStreams, type NextDay, type ThesisCheck, type ThesisResponse, type TickerRanking,
} from "../../lib/api";
import {
  Chip, CountUp, Delta, Empty, Panel, PanelHead, RankMeter, Skeleton, SkeletonPanel, Stat,
} from "../../components/ui";
import { AttributionBars, PriceChart } from "../../components/charts";
import FundamentalsPanel from "../../components/Fundamentals";
import ThesisPanel from "../../components/Thesis";
import NewsStreamsPanel from "../../components/NewsStreams";
import WorldLinksPanel from "../../components/WorldLinks";
import { NextDayPanel } from "../../components/NextDay";

const STAGES = [
  "Fetching price history",
  "Scoring news sentiment",
  "Computing indicators",
  "Ranking against the universe",
];

export default function StockPage() {
  const params = useParams<{ ticker: string }>();
  const router = useRouter();
  const ticker = decodeURIComponent(params.ticker ?? "").toUpperCase();

  const [data, setData] = useState<AssetData | null>(null);
  const [rank, setRank] = useState<TickerRanking | null>(null);
  const [card, setCard] = useState<Scorecard | null>(null);
  const [fund, setFund] = useState<Fundamentals | null>(null);
  const [thesis, setThesis] = useState<ThesisResponse | null>(null);
  const [tcheck, setTcheck] = useState<ThesisCheck | null>(null);
  const [news, setNews] = useState<NewsStreams | null>(null);
  const [nextDay, setNextDay] = useState<NextDay | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState(0);
  const [preparing, setPreparing] = useState(false);

  const load = useCallback(async () => {
    setError(null); setData(null); setRank(null); setFund(null);
    setThesis(null); setTcheck(null); setNews(null); setNextDay(null);
    try {
      // Try the cache first; only pay for the JIT pipeline if it is missing.
      let asset: AssetData | null = null;
      try { asset = await api.assetData(ticker); } catch { /* fall through */ }

      if (!asset || !asset.chart_data?.length) {
        setPreparing(true);
        const timer = setInterval(
          () => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 4200);
        try {
          await api.jitTrigger(ticker);
          asset = await api.assetData(ticker);
        } finally {
          clearInterval(timer); setPreparing(false);
        }
      }

      if (!asset?.chart_data?.length) {
        setError(`No market data available for ${ticker}.`);
        return;
      }
      setData({ ...asset, chart_data: [...asset.chart_data].reverse() });
      api.nextDay(ticker).then(setNextDay)
        .catch(() => setNextDay({ ticker, available: false, target: 0.9 }));
      api.tickerRanking(ticker).then(setRank).catch(() => setRank(null));
      api.tickerScorecard(ticker).then(setCard).catch(() => setCard(null));
      api.fundamentals(ticker).then(setFund)
        .catch(() => setFund({ ticker, available: false }));
      api.thesis(ticker).then(setThesis)
        .catch(() => setThesis({ ticker, available: false }));
      api.thesisCheck(ticker).then(setTcheck).catch(() => setTcheck(null));
      api.newsStreams(ticker).then(setNews).catch(() => setNews(null));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach the engine.");
    }
  }, [ticker]);

  useEffect(() => { if (ticker) load(); }, [ticker, load]);

  /* ------------------------------------------------------- preparing */
  if (preparing) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-16 max-w-lg mx-auto">
        <Panel className="p-8">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-2 h-2 rounded-full bg-brass animate-pulse-dot" />
            <h2 className="font-mono text-sm font-bold text-chalk">
              Preparing {ticker.replace(".NS", "")}
            </h2>
          </div>
          <ul className="space-y-3">
            {STAGES.map((s, i) => (
              <li key={s} className="flex items-center gap-3">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors duration-500
                  ${i < stage ? "bg-up" : i === stage ? "bg-brass animate-pulse-dot" : "bg-ink-600"}`} />
                <span className={`text-xs transition-colors duration-500
                  ${i <= stage ? "text-chalk-soft" : "text-chalk-dim"}`}>{s}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 h-1 bg-ink-700 rounded-full overflow-hidden">
            <div className="h-full bg-brass rounded-full transition-[width] duration-[1200ms] ease-out"
                 style={{ width: `${((stage + 1) / STAGES.length) * 100}%` }} />
          </div>
          <p className="mt-4 text-[11px] text-chalk-dim leading-relaxed">
            First look at a new ticker downloads five years of history and scores its news.
            This takes a minute or two, once.
          </p>
        </Panel>
      </div>
    );
  }

  /* ----------------------------------------------------------- error */
  if (error) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-16 max-w-lg mx-auto">
        <Panel>
          <Empty icon={CircleAlert} title={`Couldn't load ${ticker}`} body={error}
            action={
              <div className="flex gap-2">
                <button onClick={load}
                  className="px-3.5 py-2 rounded-lg bg-brass text-ink text-xs font-bold
                             hover:bg-brass-bright transition-colors">Try again</button>
                <button onClick={() => router.push("/")}
                  className="px-3.5 py-2 rounded-lg border border-ink-600 text-chalk-soft
                             text-xs font-semibold hover:border-ink-500 transition-colors">Go back</button>
              </div>
            } />
        </Panel>
      </div>
    );
  }

  /* --------------------------------------------------------- loading */
  if (!data) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-[1400px] mx-auto space-y-5">
        <Skeleton className="h-10 w-56" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <div className="grid lg:grid-cols-3 gap-5">
          <Skeleton className="lg:col-span-2 h-[420px] rounded-xl" />
          <SkeletonPanel rows={6} />
        </div>
      </div>
    );
  }

  const bars = data.chart_data;
  const last = bars[bars.length - 1];
  const prev = bars[bars.length - 2] ?? last;
  const dayChange = prev.close ? last.close / prev.close - 1 : 0;

  const r30 = rank?.rankings.find((r) => r.horizon_days === 30);
  const r7 = rank?.rankings.find((r) => r.horizon_days === 7);

  let shap: { feature: string; impact: number }[] = [];
  if (data.predictions.shap_values) {
    try {
      shap = Object.entries(JSON.parse(data.predictions.shap_values) as Record<string, number>)
        .map(([k, v]) => ({ feature: k.replace(/_/g, " "), impact: Number(v) }))
        .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact))
        .slice(0, 5);
    } catch { /* ignore malformed */ }
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-[1400px] mx-auto">

      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-5 mb-7 animate-fade-up">
        <div>
          <button onClick={() => router.back()}
            className="flex items-center gap-1.5 text-[11px] text-chalk-faint hover:text-chalk
                       transition-colors mb-3 font-medium">
            <ArrowLeft size={12} /> Back
          </button>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-extrabold tracking-tight text-chalk font-mono">
              {ticker.replace(".NS", "")}
            </h1>
            {r30 && <Chip tone={r30.decile >= 9 ? "up" : r30.decile <= 3 ? "down" : "brass"}>
              Rank {r30.rank_pos} / {r30.universe}
            </Chip>}
          </div>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-chalk num">
            <CountUp value={last.close} format={(n) => inr(n)} />
          </div>
          <div className="mt-1 flex items-center gap-2 justify-end">
            <Delta value={dayChange} format={(n) => pct(n)} />
            <span className="text-[11px] text-chalk-dim">{last.date}</span>
          </div>
        </div>
      </header>

      <section className="mb-5 animate-fade-up">
        <NextDayPanel data={nextDay} />
      </section>

      {/* Forecast strip — each number sits next to its own record */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 stagger">
        <Stat accent label="7-day outlook"
          value={r7?.mean_return != null ? pct(r7.mean_return) : "—"}
          hint={r7 ? `Decile ${r7.decile} · ${((r7.hit_rate ?? 0) * 100).toFixed(0)}% positive historically` : "Not ranked"} />
        <Stat accent label="30-day outlook"
          value={r30?.mean_return != null ? pct(r30.mean_return) : "—"}
          hint={r30 ? `Decile ${r30.decile} · ${((r30.hit_rate ?? 0) * 100).toFixed(0)}% positive historically` : "Not ranked"} />
        <Stat label="12-1 momentum"
          value={r30?.mom_12_1 != null ? pct(r30.mom_12_1) : "—"}
          hint="Return from 12 months ago to 1 month ago" />
        <Stat label="Live hit rate"
          value={card?.status === "ok" && card.horizons?.["30"]
            ? `${(card.horizons["30"].hit_rate * 100).toFixed(0)}%`
            : "—"}
          hint={card?.status === "ok" && card.horizons?.["30"]
            ? `${card.horizons["30"].n_resolved} matured calls on this name`
            : "No matured calls yet"} />
      </section>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Chart */}
        <Panel className="lg:col-span-2 p-5 h-[440px] animate-fade-up">
          <PriceChart data={bars} />
        </Panel>

        {/* Rank */}
        <Panel className="overflow-hidden animate-fade-up">
          <PanelHead icon={Target} title="Universe rank" />
          <div className="p-5 space-y-5">
            {r30 ? (
              <>
                <RankMeter rank={r30.rank_pos} universe={r30.universe} decile={r30.decile} />
                <div className="grid grid-cols-2 gap-4 pt-4 hairline">
                  <div>
                    <div className="label mb-1">Hist. mean</div>
                    <Delta value={r30.mean_return} format={(n) => pct(n)} size="sm" showIcon={false} />
                  </div>
                  <div>
                    <div className="label mb-1">Typical range</div>
                    <div className="num text-[11px] text-chalk-soft">
                      {pct(r30.p25_return)} … {pct(r30.p75_return)}
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-chalk-dim leading-relaxed pt-1">
                  {rank?.note}
                </p>
              </>
            ) : (
              <Empty icon={Target} title="Not ranked"
                body="Needs 12 months of history to compute momentum." />
            )}
          </div>
        </Panel>

        {/* The case */}
        <div className="lg:col-span-2 animate-fade-up">
          <ThesisPanel data={thesis} check={tcheck} />
        </div>

        {/* Fundamentals */}
        <div className="animate-fade-up">
          <FundamentalsPanel data={fund} />
        </div>

        {/* Attribution */}
        <Panel className="overflow-hidden animate-fade-up">
          <PanelHead icon={Activity} title="Model attribution" />
          <div className="p-5">
            {shap.length > 0
              ? <AttributionBars items={shap} />
              : <Empty icon={Activity} title="No attribution" body="Run the training stage to generate it." />}
          </div>
        </Panel>

        {/* World events */}
        <div className="lg:col-span-2 animate-fade-up">
          <WorldLinksPanel data={news} />
        </div>

        {/* News — company, official, sector, world */}
        <div className="lg:col-span-3 animate-fade-up">
          <NewsStreamsPanel data={news} />
        </div>
      </div>
    </div>
  );
}
