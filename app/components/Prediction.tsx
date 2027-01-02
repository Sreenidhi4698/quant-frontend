"use client";

import Link from "next/link";
import {
  CalendarClock, CheckCircle2, CircleHelp, Droplet, Globe, Moon, Ruler, Target,
} from "lucide-react";
import { inr, pct, type Driver, type NextDay } from "../lib/api";
import {
  leanTone, leanWords, longDay, nextWeekday, reason, rupees, size, trust,
} from "../lib/words";
import { Chip, Empty, Panel, Skeleton } from "./ui";

/** A bar from low to high, with today's price and the best guess marked on it. */
export function RangeBar({ low, high, now, best }: {
  low: number; high: number; now: number; best?: number | null;
}) {
  const at = (v: number) => `${Math.min(100, Math.max(0, ((v - low) / (high - low)) * 100))}%`;
  return (
    <div className="relative h-3 rounded-full bg-brass/35" role="img"
         aria-label={`From ${inr(low)} to ${inr(high)}. Price now ${inr(now)}.`}>
      <span className="absolute -top-1 -bottom-1 w-0.5 rounded bg-chalk-faint" style={{ left: at(now) }} />
      {best != null && (
        <span className="absolute top-1/2 w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full
                         bg-brass border-2 border-ink-800" style={{ left: at(best) }} />
      )}
    </div>
  );
}

const ICON = { us: Globe, oil: Droplet } as const;

/** What happened in the world, what that usually does here, and the news on it. */
export function Reasons({ drivers }: { drivers: Driver[] }) {
  return (
    <ul className="space-y-5">
      {drivers.map((d) => {
        const Icon = ICON[d.key];
        const r = reason(d);
        const push = Math.abs(d.effect) < 0.0005 ? null : d.effect;
        return (
          <li key={d.key} className="flex gap-3.5">
            <span className="w-9 h-9 rounded-xl bg-ink-700 border border-ink-600 grid place-items-center shrink-0">
              <Icon size={16} className="text-brass" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[15px] font-semibold text-chalk leading-snug">{r.happened}</p>
                {push != null && (
                  <Chip tone={push > 0 ? "up" : "down"} className="shrink-0">
                    pushes {push > 0 ? "up" : "down"} {size(push, 2)}
                  </Chip>
                )}
              </div>
              <p className="text-sm text-chalk-soft leading-relaxed mt-1">{r.means}</p>
              {!!d.headlines?.length && (
                <div className="mt-3 pl-3.5 border-l-2 border-ink-600 space-y-2">
                  <p className="text-[13px] text-chalk-faint">In the news at the time</p>
                  {d.headlines.map((h) => (
                    <a key={h.url} href={h.url} target="_blank" rel="noopener noreferrer"
                       className="block text-sm text-chalk-soft hover:text-chalk leading-snug">
                      {h.title} <span className="text-[13px] text-chalk-faint">({h.publisher})</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Shown until US markets have closed and the morning update is in. */
export function WaitingForMorning({ target }: { target: string }) {
  return (
    <div className="flex gap-3.5">
      <span className="w-9 h-9 rounded-xl bg-ink-700 border border-ink-600 grid place-items-center shrink-0">
        <Moon size={16} className="text-brass" />
      </span>
      <div>
        <p className="text-[15px] font-semibold text-chalk">Up or down? We say so in the morning.</p>
        <p className="text-sm text-chalk-soft leading-relaxed mt-1">
          US markets trade while India sleeps, and what happens there often sets the mood here.
          Once they close, this page is updated, before India opens at 9:15 am on {longDay(target)}.
        </p>
      </div>
    </div>
  );
}

function Why({ icon: Icon, title, children }: {
  icon: React.ElementType; title: string; children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3.5">
      <span className="w-9 h-9 rounded-xl bg-ink-700 border border-ink-600 grid place-items-center shrink-0">
        <Icon size={16} className="text-brass" />
      </span>
      <div>
        <p className="text-[15px] font-semibold text-chalk leading-snug">{title}</p>
        <p className="text-sm text-chalk-soft leading-relaxed mt-1">{children}</p>
      </div>
    </div>
  );
}

/** The prediction for one company, and every reason behind it. */
export default function Prediction({ data, name }: { data: NextDay | null; name: string }) {
  if (!data) return <Panel className="p-6"><Skeleton className="h-64" /></Panel>;
  const f = data.forecast;
  if (!f) {
    return (
      <Panel>
        <Empty icon={Target} title="No prediction for this company yet"
          body="We need about three months of past prices before we can make one." />
      </Panel>
    );
  }
  const m = data.morning;
  const target = m?.target ?? nextWeekday(f.as_of);
  const low = m?.low ?? f.low, high = m?.high ?? f.high;
  const half = (high - low) / 2 / f.base_close;
  const jumpy = half > 0.045 ? "jumps around more than most" : half < 0.025 ? "is calmer than most" : "moves about as much as most";

  return (
    <div className="grid lg:grid-cols-5 gap-5">
      <Panel className="lg:col-span-2 p-5 sm:p-6">
        <p className="text-sm font-semibold text-brass">Our prediction</p>
        <h2 className="text-lg font-bold text-chalk mt-0.5">
          End of {longDay(target)}
        </h2>

        {m && (
          <div className="mt-4">
            <Chip tone={leanTone(m.lean, m.expected_return)} className="!text-sm !px-3 !py-1">
              {leanWords(m.lean, m.expected_return)}
            </Chip>
            <p className="mt-3 text-sm text-chalk-soft">Our best single guess</p>
            <p className="num text-3xl font-bold text-chalk">{rupees(m.best)}</p>
            <p className="text-sm text-chalk-faint mt-0.5">
              {Math.abs(m.expected_return) < 0.0015 ? "About the same as now"
                : `${size(m.expected_return, 2)} ${m.expected_return > 0 ? "more" : "less"} than now (${inr(f.base_close)})`}
            </p>
          </div>
        )}

        <div className="mt-5">
          <p className="text-sm text-chalk-soft">
            {m ? "It should end the day" : "The price should end the day"} between
          </p>
          <div className="flex items-baseline justify-between gap-3 mt-1.5 mb-3">
            <span className="num text-xl font-bold text-chalk">{rupees(low)}</span>
            <span className="text-sm text-chalk-faint">and</span>
            <span className="num text-xl font-bold text-chalk">{rupees(high)}</span>
          </div>
          <RangeBar low={low} high={high} now={f.base_close} best={m?.best} />
          <p className="text-[13px] text-chalk-faint mt-3 leading-relaxed">
            Grey line: the price now, {inr(f.base_close)}.{m && " Gold dot: our best guess."}{" "}
            We expect prices to stay inside a range like this 9 times out of 10.
          </p>
        </div>

        {data.awaiting_grade && (
          <p className="mt-4 text-sm text-brass leading-relaxed">
            This day is over. Tonight we check how we did and make the next prediction.
          </p>
        )}
      </Panel>

      <Panel className="lg:col-span-3 p-5 sm:p-6">
        <h2 className="text-lg font-bold text-chalk mb-5">Why we think so</h2>
        <div className="space-y-5">
          {m ? <Reasons drivers={m.drivers} /> : !data.awaiting_grade && <WaitingForMorning target={target} />}
          {m && m.drivers.some((d) => Math.abs(d.effect) >= 0.0005) && Math.abs(m.follows - 1) > 0.2 && (
            <Why icon={Globe} title={`${name} ${m.follows > 1 ? "reacts more than most" : "reacts less than most"}`}>
              When the whole market moves 1%, this share usually moves about {m.follows.toFixed(1)}%.
              The pushes above already allow for that.
            </Why>
          )}
          <Why icon={Ruler} title={`This share ${jumpy}`}>
            From how it has moved lately, one day can take it about {size(half)} either way.
            That sets how wide the range is.
          </Why>
          {data.results && (
            <Why icon={CalendarClock} title={`Results are due on ${longDay(data.results.date)}`}>
              That is when the company tells everyone how much money it made, and the price often jumps.
              {data.results.widened ? " So we made this range wider." : " The range will widen just before that day."}
            </Why>
          )}
          <Why icon={CircleHelp} title="How sure are we?">
            {m && data.morning_record ? trust(m.lean, data.morning_record) + " " : ""}
            Nobody can see sudden news coming. A surprise can push the price outside the range.
          </Why>
        </div>
        <Link href="/learn" className="inline-block mt-5 text-sm font-semibold text-brass hover:text-brass-bright">
          How does this work?
        </Link>
      </Panel>
    </div>
  );
}

/** Were earlier predictions for this company right? */
export function PastPredictions({ data }: { data: NextDay | null }) {
  const hist = data?.history ?? [];
  if (!data?.forecast) return null;
  return (
    <Panel className="p-5 sm:p-6">
      <h2 className="text-lg font-bold text-chalk">Were we right before?</h2>
      {hist.length === 0 ? (
        <p className="text-sm text-chalk-soft mt-2 leading-relaxed">
          Nothing to check yet. Each prediction is compared with the real price the same evening,
          and our misses stay listed here.
        </p>
      ) : (
        <>
          <p className="text-sm text-chalk-soft mt-1">
            {hist.length === 1 ? "Only one day checked so far."
              : `${hist.filter((h) => h.inside).length} of the last ${hist.length} days ended inside our range.`}
          </p>
          <ul className="divide-y divide-ink-600 mt-3">
            {hist.map((h) => (
              <li key={h.as_of} className="py-3 flex items-start gap-3">
                {h.inside
                  ? <CheckCircle2 size={17} className="text-up mt-0.5 shrink-0" />
                  : <Target size={17} className="text-down mt-0.5 shrink-0" />}
                <div className="text-sm leading-relaxed">
                  <p className="text-chalk font-semibold">
                    {longDay(h.target_date)}: {h.inside ? "inside the range" : "missed"}
                  </p>
                  <p className="text-chalk-soft">
                    We said <span className="num">{rupees(h.low)}</span> to <span className="num">{rupees(h.high)}</span>.
                    It ended at <span className="num">{inr(h.actual)}</span> ({pct(h.actual_return, 1)}).
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
