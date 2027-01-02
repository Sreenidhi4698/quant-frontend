"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, LineChart, Newspaper } from "lucide-react";
import {
  api, inr, type FamiliarStock, type NextDayRecord, type Outlook, type Pick,
} from "./lib/api";
import { leanTone, leanWords, longDay, outOf100, rupees, size, trust } from "./lib/words";
import { Chip, Panel, Skeleton } from "./components/ui";
import { RangeBar, Reasons, WaitingForMorning } from "./components/Prediction";
import SearchCommand from "./components/SearchCommand";

const STEPS = [
  { icon: LineChart, title: "1. We look at past prices",
    body: "How much does this share usually move in a day? That gives a range it should stay inside." },
  { icon: Newspaper, title: "2. We look at the world",
    body: "What happened in US markets and to the oil price overnight? That tells us if up or down is more likely." },
  { icon: CheckCircle2, title: "3. We check ourselves",
    body: "Every evening we compare each prediction with the real price, and show the result. Misses too." },
];

function Row({ s }: { s: FamiliarStock }) {
  return (
    <li>
      {/* prefetch off: every stock link in view would otherwise load its data
          before anyone clicks, against a database billed per request. */}
      <Link href={`/stock/${encodeURIComponent(s.ticker)}`} prefetch={false}
        className="group grid sm:grid-cols-[1.3fr_1.6fr_auto] gap-x-6 gap-y-3 items-center px-5 py-4
                   hover:bg-ink-700/45 transition-colors">
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold text-chalk truncate">{s.name ?? s.ticker}</span>
          <span className="block text-sm text-chalk-faint">Now <span className="num">{inr(s.base_close)}</span></span>
        </span>
        <span>
          <RangeBar low={s.low} high={s.high} now={s.base_close} best={s.best} />
          <span className="flex justify-between mt-2 num text-[13px] text-chalk-soft">
            <span>{rupees(s.low)}</span><span>{rupees(s.high)}</span>
          </span>
        </span>
        <span className="flex items-center gap-2 sm:justify-end sm:w-52">
          {s.lean
            ? <Chip tone={leanTone(s.lean, s.expected_return ?? 0)}>{leanWords(s.lean, s.expected_return ?? 0)}</Chip>
            : <span className="text-sm text-chalk-faint">See why</span>}
          <ArrowRight size={15} className="text-chalk-dim group-hover:text-brass shrink-0 ml-auto sm:ml-0" />
        </span>
      </Link>
    </li>
  );
}

export default function Home() {
  const [o, setO] = useState<Outlook | null>(null);
  const [failed, setFailed] = useState(false);
  const [ranges, setRanges] = useState<NextDayRecord | null | undefined>(undefined);
  const [picks, setPicks] = useState<Pick[] | null>(null);

  useEffect(() => {
    api.outlook().then(setO).catch(() => setFailed(true));
    api.nextDayRecord().then(setRanges).catch(() => setRanges(null));
    api.rankings(30, 5).then((r) => setPicks(r.picks)).catch(() => setPicks([]));
  }, []);

  const m = o?.market;
  const live = ranges?.status === "ok" ? ranges : null;
  const inside = live ? Math.round(live.coverage * live.n) : 0;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-5xl mx-auto space-y-8">

      <section className="animate-fade-up relative z-20">
        <h1 className="text-3xl sm:text-[2.6rem] font-extrabold tracking-tight text-chalk leading-[1.1]">
          What could a share price do tomorrow?
        </h1>
        <p className="mt-3 text-base text-chalk-soft max-w-2xl leading-relaxed">
          Every day we predict where about 500 Indian companies&apos; share prices will end the next
          day. We tell you why, in plain words. Then we check if we were right.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-96"><SearchCommand hotkey={false} placeholder="Type a company, like Reliance" /></div>
          <Link href="/learn" className="btn-ghost h-10">New to shares? Start here</Link>
        </div>
      </section>

      {/* The market, and why */}
      <Panel className="p-5 sm:p-7 animate-fade-up">
        {failed ? (
          <p className="text-sm text-chalk-soft">We can&apos;t load the prediction right now. Please try again in a minute.</p>
        ) : !o ? <Skeleton className="h-52" /> : !o.available ? (
          <p className="text-sm text-chalk-soft">The first prediction is not ready yet.</p>
        ) : (
          <div className="grid lg:grid-cols-5 gap-8">
            <div className="lg:col-span-2">
              <p className="text-sm font-semibold text-brass">Indian shares overall</p>
              <h2 className="text-xl font-bold text-chalk mt-0.5">{longDay(o.target)}</h2>
              {m ? (
                <>
                  <p className={`mt-4 text-2xl font-extrabold leading-tight ${
                    { up: "text-up", down: "text-down", neutral: "text-chalk" }[leanTone(m.lean, m.expected_return)]}`}>
                    {leanWords(m.lean, m.expected_return)}
                  </p>
                  {m.lean !== "none" && (
                    <p className="text-sm text-chalk-soft mt-2">
                      We expect a typical share to {m.expected_return > 0 ? "gain" : "lose"} about {size(m.expected_return, 2)}.
                    </p>
                  )}
                  <p className="text-sm text-chalk-soft mt-3 leading-relaxed">{trust(m.lean, o.record.backtest)}</p>
                </>
              ) : (
                <p className="text-sm text-chalk-soft mt-4 leading-relaxed">
                  {o.awaiting_grade
                    ? "This day is over. Tonight we check how we did and make the next prediction."
                    : "The ranges below are ready. The up or down part comes in the morning."}
                </p>
              )}
            </div>
            <div className="lg:col-span-3 lg:border-l lg:border-ink-600 lg:pl-8">
              <h3 className="text-base font-bold text-chalk mb-4">What happened in the world</h3>
              {m ? <Reasons drivers={m.drivers} /> : <WaitingForMorning target={o.target} />}
            </div>
          </div>
        )}
      </Panel>

      {/* Companies people know */}
      {!!o?.familiar?.length && (
        <section className="animate-fade-up">
          <h2 className="text-xl font-bold text-chalk">Companies you may know</h2>
          <p className="text-sm text-chalk-soft mt-1 mb-4 leading-relaxed">
            The gold bar is where we think each price will end {longDay(o.target)}. The grey line is the
            price now{m ? ", and the dot is our best guess" : ""}. Tap one to see why.
          </p>
          <Panel className="overflow-hidden">
            <ul className="divide-y divide-ink-600">{o.familiar.map((s) => <Row key={s.ticker} s={s} />)}</ul>
          </Panel>
        </section>
      )}

      {/* Did it work? */}
      <section className="grid md:grid-cols-2 gap-5 animate-fade-up">
        <Panel className="p-5 sm:p-6">
          <h2 className="text-lg font-bold text-chalk">Are the predictions any good?</h2>
          {ranges === undefined ? <Skeleton className="h-28 mt-4" /> : live ? (
            <>
              <p className="mt-3 text-sm text-chalk-soft">
                {live.days === 1 ? "On our first day" : `Over ${live.days} days so far`}
              </p>
              <p className="text-3xl font-extrabold text-chalk mt-0.5">
                <span className="num">{inside.toLocaleString("en-IN")}</span>
                <span className="text-lg font-semibold text-chalk-soft"> of {live.n.toLocaleString("en-IN")} right</span>
              </p>
              <p className="text-sm text-chalk-soft mt-2 leading-relaxed">
                &ldquo;Right&rdquo; means the price ended inside our range. Our goal is 9 out of 10.
                {live.days < 20 && " It is still early, so don't read too much into this."}
              </p>
            </>
          ) : <p className="text-sm text-chalk-soft mt-3">Results appear here after the first evening check.</p>}
          {o && o.record.backtest.direction.all.right != null && (
            <p className="text-sm text-chalk-soft mt-3 pt-3 hairline leading-relaxed">
              Saying up or down is much harder. In tests on {o.record.backtest.days} past days we got
              it right {outOf100(o.record.backtest.direction.all.right)}.
            </p>
          )}
        </Panel>

        <Panel className="p-5 sm:p-6">
          <h2 className="text-lg font-bold text-chalk">Shares that have risen most steadily</h2>
          <p className="text-sm text-chalk-soft mt-1 leading-relaxed">
            Shares that rose over the past year have kept rising slightly more often than others. Not a promise.
          </p>
          {picks === null ? <Skeleton className="h-40 mt-4" /> : (
            <ol className="mt-3 divide-y divide-ink-600">
              {picks.map((p) => (
                <li key={p.ticker}>
                  <Link href={`/stock/${encodeURIComponent(p.ticker)}`} prefetch={false}
                    className="flex items-center gap-3 py-2.5 group">
                    <span className="num text-sm text-chalk-faint w-4">{p.rank_pos}</span>
                    <span className="text-sm font-semibold text-chalk group-hover:text-brass truncate">
                      {p.company_name ?? p.ticker.replace(".NS", "")}
                    </span>
                    <span className="text-[13px] text-chalk-faint truncate ml-auto max-w-[40%]">{p.sector}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
          <Link href="/screener" className="inline-block mt-3 text-sm font-semibold text-brass hover:text-brass-bright">
            See all stocks
          </Link>
        </Panel>
      </section>

      <section className="animate-fade-up">
        <h2 className="text-xl font-bold text-chalk mb-4">How it works</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {STEPS.map(({ icon: Icon, title, body }) => (
            <Panel key={title} className="p-5">
              <Icon size={20} className="text-brass" />
              <h3 className="text-[15px] font-bold text-chalk mt-3">{title}</h3>
              <p className="text-sm text-chalk-soft mt-1.5 leading-relaxed">{body}</p>
            </Panel>
          ))}
        </div>
      </section>
    </div>
  );
}
