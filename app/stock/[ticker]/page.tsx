"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, CircleAlert, Target } from "lucide-react";
import {
  api, inr, pct,
  type AssetData, type Fundamentals, type Scorecard,
  type NewsStreams, type NextDay, type ThesisCheck, type ThesisResponse, type TickerRanking,
} from "../../lib/api";
import {
  CountUp, Delta, Empty, Panel, PanelHead, RankMeter, Skeleton, SkeletonPanel, Stat,
} from "../../components/ui";
import { PriceChart } from "../../components/charts";
import FundamentalsPanel from "../../components/Fundamentals";
import ThesisPanel from "../../components/Thesis";
import NewsStreamsPanel from "../../components/NewsStreams";
import WorldLinksPanel from "../../components/WorldLinks";
import Prediction, { PastPredictions } from "../../components/Prediction";
import Term from "../../components/Term";
import { longDay } from "../../lib/words";

const STAGES = [
  "Getting past prices",
  "Reading the news",
  "Working out how much it usually moves",
  "Comparing it with other companies",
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
      api.tickerRanking(ticker).then(setRank).catch(() => setRank({ ticker, rankings: [] } as unknown as TickerRanking));
      api.tickerScorecard(ticker).then(setCard).catch(() => setCard({ status: "empty" } as unknown as Scorecard));
      api.fundamentals(ticker).then(setFund)
        .catch(() => setFund({ ticker, available: false }));
      api.thesis(ticker).then(setThesis)
        .catch(() => setThesis({ ticker, available: false }));
      api.thesisCheck(ticker).then(setTcheck).catch(() => setTcheck(null));
      api.newsStreams(ticker).then(setNews).catch(() => setNews(null));
    } catch (e) {
      setError(e instanceof Error ? e.message : "We can't load this right now.");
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
          <p className="mt-4 text-[13px] text-chalk-dim leading-relaxed">
            The first look at a company takes a minute or two. After that it is quick.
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
      <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-5xl mx-auto space-y-5">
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

  const short = ticker.replace(".NS", "");
  const name = (nextDay?.name ?? short).replace(/ (Ltd|Limited)\.?$/i, "");

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-5xl mx-auto">

      <header className="flex flex-wrap items-end justify-between gap-5 mb-6 animate-fade-up">
        <div className="min-w-0">
          <button onClick={() => router.back()}
            className="flex items-center gap-1.5 text-sm text-chalk-faint hover:text-chalk transition-colors mb-3">
            <ArrowLeft size={14} /> Back
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-chalk">{name}</h1>
          <p className="text-sm text-chalk-faint mt-1">
            {short}{nextDay?.industry ? ` · ${nextDay.industry}` : ""}
          </p>
        </div>
        <div className="sm:text-right">
          <div className="text-3xl font-bold text-chalk num">
            <CountUp value={last.close} format={(n) => inr(n)} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 sm:justify-end text-sm">
            <Delta value={dayChange} format={(n) => pct(n)} />
            <span className="text-chalk-faint">on {longDay(last.date)}</span>
          </div>
        </div>
      </header>

      <div className="space-y-5">
        <section className="animate-fade-up"><Prediction data={nextDay} name={name} /></section>

        <section className="animate-fade-up">
          <NewsStreamsPanel data={news} />
          <p className="text-sm text-chalk-faint mt-2.5 leading-relaxed">
            These headlines are background. In our tests, a company&apos;s own headlines did not help
            predict the next day, so they don&apos;t change our number.
          </p>
        </section>

        <div className="grid lg:grid-cols-2 gap-5 items-start">
          <PastPredictions data={nextDay} />
          <WorldLinksPanel data={news} />
        </div>

        <Panel className="p-5 h-[420px]"><PriceChart data={bars} /></Panel>

        {/* Everything a newcomer can safely skip. */}
        <details className="group panel">
          <summary className="cursor-pointer list-none px-5 py-4 flex items-center justify-between gap-4">
            <span>
              <span className="block text-lg font-bold text-chalk">More about this company</span>
              <span className="block text-sm text-chalk-soft mt-0.5">
                Is it strong? Is it cheap or expensive? For when you want to dig deeper.
              </span>
            </span>
            <ChevronDown size={18} className="text-chalk-faint shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="p-5 border-t border-ink-600 space-y-5">
            <p className="text-sm text-chalk-soft leading-relaxed">
              Tap any word with a dotted line under it to see what it means. We also sort all companies
              by how steadily their price has risen over the past year, and split them into ten groups.
              Group 10 rose the most.
            </p>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Stat label={<Term k="histReturn">Companies like this, after 7 days</Term>}
                value={r7?.mean_return != null ? pct(r7.mean_return) : "—"}
                hint={!rank ? "Loading" : r7 ? `On average in the past. ${((r7.hit_rate ?? 0) * 100).toFixed(0)} in 100 rose.` : "Not enough history"} />
              <Stat label={<Term k="histReturn">After 30 days</Term>}
                value={r30?.mean_return != null ? pct(r30.mean_return) : "—"}
                hint={!rank ? "Loading" : r30 ? `On average in the past. ${((r30.hit_rate ?? 0) * 100).toFixed(0)} in 100 rose.` : "Not enough history"} />
              <Stat label={<Term k="momentum">Change over the past year</Term>}
                value={r30?.mom_12_1 != null ? pct(r30.mom_12_1) : "—"}
                hint="Leaving out the last month" />
              <Stat label={<Term k="hitRate">Our 30-day guesses here</Term>}
                value={card?.status === "ok" && card.horizons?.["30"]
                  ? `${(card.horizons["30"].hit_rate * 100).toFixed(0)}% right` : "—"}
                hint={!card ? "Loading" : card.status === "ok" && card.horizons?.["30"]
                  ? `${card.horizons["30"].n_resolved} checked so far` : "None checked yet"} />
            </section>
            <div className="grid lg:grid-cols-3 gap-5 items-start">
              <div className="lg:col-span-2 space-y-5">
                <ThesisPanel data={thesis} check={tcheck} />
              </div>
              <div className="space-y-5">
                <Panel className="overflow-hidden">
                  <PanelHead icon={Target} title="Place among all companies" />
                  <div className="p-5">
                    {!rank ? <Skeleton className="h-24" /> : r30
                      ? <RankMeter rank={r30.rank_pos} universe={r30.universe} decile={r30.decile} />
                      : <Empty icon={Target} title="Not placed yet" body="This needs a year of past prices." />}
                  </div>
                </Panel>
                <FundamentalsPanel data={fund} />
              </div>
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
