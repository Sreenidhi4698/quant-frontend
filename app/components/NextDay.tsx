"use client";

import { CalendarClock, MoveHorizontal } from "lucide-react";
import { inr, pct, type NextDay, type NextDayRecord } from "../lib/api";
import { Chip, Empty, Panel, PanelHead, Skeleton } from "./ui";
import Term from "./Term";

const whole = (n: number) => `${Math.round(n * 100)}%`;
const oneDp = (n: number) => `${(n * 100).toFixed(1)}%`;
const day = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** One past range with the close that followed it, on a shared % scale. */
function PastRange({ h, span }: { h: NonNullable<NextDay["history"]>[number]; span: number }) {
  const at = (r: number) => `${Math.min(100, Math.max(0, 50 + (r / span) * 50))}%`;
  return (
    <li className="grid grid-cols-[3.4rem_1fr_6.5rem] items-center gap-3 py-1.5">
      <span className="num text-[11px] text-chalk-dim">{day(h.target_date)}</span>
      <span className="relative h-2 rounded-full bg-ink-700">
        <span className="absolute inset-y-0 rounded-full bg-brass/35"
          style={{ left: at(h.low_return), right: `calc(100% - ${at(h.high_return)})` }} />
        <span className={`absolute top-1/2 w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full
                          border-2 border-ink-800 ${h.inside ? "bg-brass" : "bg-down"}`}
          style={{ left: at(h.actual_return) }} />
      </span>
      <span className="text-right">
        <span className="num text-[11px] text-chalk-soft">{pct(+h.actual_return.toFixed(3) + 0, 1)}</span>{" "}
        <span className={`text-[10px] ${h.inside ? "text-chalk-dim" : "text-down"}`}>
          {h.inside ? "inside" : "missed"}
        </span>
      </span>
    </li>
  );
}

/** Where this stock should close next session, and how past ranges did. */
export function NextDayPanel({ data }: { data: NextDay | null }) {
  const f = data?.forecast;
  const hist = data?.history ?? [];
  const span = Math.max(0.01, ...hist.flatMap(
    (h) => [-h.low_return, h.high_return, Math.abs(h.actual_return)])) * 1.1;

  return (
    <Panel className="overflow-hidden">
      <PanelHead icon={MoveHorizontal} title="Next trading day"
        right={f && <Chip tone="brass">{whole(data.target)} range</Chip>} />
      {!data ? (
        <div className="p-5"><Skeleton className="h-28" /></div>
      ) : !f ? (
        <Empty icon={MoveHorizontal} title="No range yet"
          body="Ranges are made each evening, for stocks with at least three months of prices." />
      ) : (
        <div className="p-5 grid md:grid-cols-2 gap-x-10 gap-y-6">
          <div>
            <p className="text-[12px] text-chalk-soft leading-relaxed">
              {data.awaiting_grade ? "The last trading day's close" : "The next close"} should
              land in this <Term k="nextDayRange">range</Term> about 9 times in 10.
              {data.awaiting_grade && " Tonight's update checks it and sets the next one."}
            </p>
            <div className="mt-4 flex items-end justify-between gap-4">
              <div>
                <div className="label mb-1">Low</div>
                <div className="num text-xl sm:text-2xl font-bold text-chalk">{inr(f.low)}</div>
                <div className="num text-[11px] text-chalk-dim mt-0.5">{pct(f.low_return, 1)}</div>
              </div>
              <div className="text-right">
                <div className="label mb-1">High</div>
                <div className="num text-xl sm:text-2xl font-bold text-chalk">{inr(f.high)}</div>
                <div className="num text-[11px] text-chalk-dim mt-0.5">{pct(f.high_return, 1)}</div>
              </div>
            </div>
            <div className="relative h-2.5 mt-4 rounded-full bg-brass/35">
              <span className="absolute -top-1 -bottom-1 w-0.5 rounded bg-chalk"
                style={{ left: `${(-f.low_return / (f.high_return - f.low_return)) * 100}%` }} />
            </div>
            {data.results && (
              <p className="mt-3 flex items-start gap-2 text-[11.5px] text-chalk-soft leading-relaxed">
                <CalendarClock size={13} className="text-brass mt-0.5 shrink-0" />
                <span>
                  <Term k="resultsDay">Results</Term> due {day(data.results.date)}.
                  {data.results.widened && " This range is wider to allow for it."}
                </span>
              </p>
            )}
            <p className="mt-3 text-[11px] text-chalk-dim leading-relaxed">
              The line marks the {day(f.as_of)} close, <span className="num">{inr(f.base_close)}</span>.
              This says how far the price may move, not which way: no up-or-down method
              tested here beat a coin flip.
            </p>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="label">How past ranges did</span>
              {data.coverage != null && (
                <span className="num text-[11px] text-chalk-soft">
                  {whole(data.coverage)} inside, {data.scored} graded
                </span>
              )}
            </div>
            {hist.length ? (
              <ul className="divide-y divide-ink-600">
                {hist.map((h) => <PastRange key={h.as_of} h={h} span={span} />)}
              </ul>
            ) : (
              <p className="text-[12px] text-chalk-faint leading-relaxed">
                Nothing graded yet. Each range is checked against the real price after the
                next close, and misses stay listed here.
              </p>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}

/** The goal the project is judged on: 90% inside, then narrower. */
export function NextDayRecordPanel({ data }: { data: NextDayRecord | null }) {
  const live = data?.status === "ok" ? data : null;
  return (
    <Panel className="overflow-hidden animate-fade-up">
      <PanelHead icon={MoveHorizontal} title="Next-day ranges" />
      {!data ? (
        <div className="p-5"><Skeleton className="h-24" /></div>
      ) : (
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="label mb-1.5"><Term k="coverage">Landed inside</Term></div>
              <div className="num text-xl font-bold text-chalk">
                {live ? oneDp(live.coverage) : "—"}
              </div>
              <div className="text-[10px] text-chalk-dim mt-0.5">goal {whole(data.target)}</div>
            </div>
            <div>
              <div className="label mb-1.5"><Term k="rangeWidth">Typical range</Term></div>
              <div className="num text-xl font-bold text-chalk">
                {live ? `±${oneDp(live.half_width)}` : "—"}
              </div>
              <div className="text-[10px] text-chalk-dim mt-0.5">narrower is better</div>
            </div>
          </div>
          <p className="pt-3 hairline text-[11px] text-chalk-faint leading-relaxed">
            {live
              ? <>{live.n.toLocaleString("en-IN")} ranges graded over {live.days}{" "}
                  {live.days === 1 ? "day" : "days"}. Worst day: {whole(live.worst_day)}. </>
              : <>No live results yet; the first arrive after the next close. </>}
            Tested on {data.backtest.days} past days: {oneDp(data.backtest.coverage)} inside
            at ±{oneDp(data.backtest.half_width)}.
          </p>
        </div>
      )}
    </Panel>
  );
}
