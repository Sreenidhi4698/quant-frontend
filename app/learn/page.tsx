"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { api, type NextDayRecord, type Outlook } from "../lib/api";
import { outOf100, size } from "../lib/words";
import { Panel } from "../components/ui";

const WORDS: [string, string][] = [
  ["Share (or stock)", "A tiny piece of a company. If you own one, you own a little of that company."],
  ["Share price", "What people are paying for one share right now. It goes up when more people want to buy than sell."],
  ["Closing price", "The last price of the day, when the market shuts at 3:30 pm. This is what we predict."],
  ["The market", "All the companies together. “The market rose” means most share prices went up."],
  ["Range", "Two prices, a low and a high. We say the closing price should land between them."],
  ["Results", "Every three months a company tells everyone how much it earned. Prices often jump that day."],
];

const DAY: [string, string, string][] = [
  ["3:30 pm", "India's market closes", "We collect the day's final prices for about 500 companies."],
  ["Evening", "We check yesterday's predictions", "Each one is compared with the real price and marked inside or missed. Then we make the next day's ranges."],
  ["Night", "US markets trade", "While India sleeps, people in New York react to the day's world news."],
  ["Early morning", "We add up or down", "We look at what US shares and the oil price did overnight, and update every prediction."],
  ["9:15 am", "India's market opens", "The prediction is now fixed. We never change it after this."],
];

export default function Learn() {
  const [o, setO] = useState<Outlook | null>(null);
  const [r, setR] = useState<NextDayRecord | null>(null);
  useEffect(() => {
    api.outlook().then(setO).catch(() => {});
    api.nextDayRecord().then(setR).catch(() => {});
  }, []);
  const b = o?.record.backtest;
  const live = r?.status === "ok" ? r : null;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-3xl mx-auto space-y-10">
      <header className="animate-fade-up">
        <h1 className="text-3xl font-extrabold tracking-tight text-chalk">How it works</h1>
        <p className="mt-3 text-base text-chalk-soft leading-relaxed">
          You don&apos;t need to know anything about shares to read this page. It takes about three minutes.
        </p>
      </header>

      <section>
        <h2 className="text-xl font-bold text-chalk mb-4">Six words to know</h2>
        <Panel className="overflow-hidden">
          <dl className="divide-y divide-ink-600">
            {WORDS.map(([w, d]) => (
              <div key={w} className="px-5 py-4 sm:grid sm:grid-cols-[10rem_1fr] gap-4">
                <dt className="text-[15px] font-semibold text-chalk">{w}</dt>
                <dd className="text-sm text-chalk-soft leading-relaxed mt-1 sm:mt-0">{d}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </section>

      <section>
        <h2 className="text-xl font-bold text-chalk">What we predict</h2>
        <p className="mt-2 text-[15px] text-chalk-soft leading-relaxed">
          Where a share price will be when the market closes on the next day. We say two things:
          the <b className="text-chalk">range</b> it should stay inside, and whether{" "}
          <b className="text-chalk">up or down</b> is more likely.
        </p>
        <p className="mt-3 text-[15px] text-chalk-soft leading-relaxed">
          Think of a weather forecast. &ldquo;Between 24 and 31 degrees&rdquo; is usually right.
          &ldquo;Exactly 27.4 degrees&rdquo; almost never is. So the range is the part to trust most.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-chalk mb-4">A day in the life of a prediction</h2>
        <ol className="border-l-2 border-ink-600 ml-1.5 space-y-6">
          {DAY.map(([when, what, more]) => (
            <li key={when} className="relative pl-6">
              <span className="absolute -left-[7px] top-1.5 w-3 h-3 rounded-full bg-brass" />
              <p className="text-sm font-semibold text-brass">{when}</p>
              <p className="text-[15px] font-semibold text-chalk">{what}</p>
              <p className="text-sm text-chalk-soft leading-relaxed mt-0.5">{more}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="text-xl font-bold text-chalk">Does the news change the prediction?</h2>
        <p className="mt-2 text-[15px] text-chalk-soft leading-relaxed">
          We tested this on past days, and the answer surprised us.
        </p>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <Panel className="p-5">
            <Check size={18} className="text-up" />
            <h3 className="text-[15px] font-bold text-chalk mt-2">World events: yes</h3>
            <p className="text-sm text-chalk-soft mt-1.5 leading-relaxed">
              Big world news shows up overnight in US share prices and in the price of oil. India
              reacts the next morning. So we use those prices, and show you the headlines beside them.
            </p>
          </Panel>
          <Panel className="p-5">
            <X size={18} className="text-down" />
            <h3 className="text-[15px] font-bold text-chalk mt-2">A company&apos;s own headlines: no</h3>
            <p className="text-sm text-chalk-soft mt-1.5 leading-relaxed">
              Good or bad headlines matched the price move on the same day about 2 times in 3. For the
              next day it was 1 in 2, the same as a coin flip. By the time you read it, the price has
              moved. So we show the headlines, but they don&apos;t change the number.
            </p>
          </Panel>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-chalk">How often are we right?</h2>
        <Panel className="mt-4 overflow-hidden">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-ink-600 [&_td]:px-5 [&_td]:py-4 [&_td]:align-top">
              <tr>
                <td className="text-chalk-soft leading-relaxed">The price ends inside our range</td>
                <td className="text-chalk font-semibold text-right">{b ? outOf100(b.coverage) : "…"}</td>
              </tr>
              <tr>
                <td className="text-chalk-soft leading-relaxed">Up or down, when the night gave a strong signal</td>
                <td className="text-chalk font-semibold text-right">
                  {b?.direction.clear.right ? outOf100(b.direction.clear.right) : "…"}
                </td>
              </tr>
              <tr>
                <td className="text-chalk-soft leading-relaxed">Up or down, on all days</td>
                <td className="text-chalk font-semibold text-right">
                  {b?.direction.all.right ? outOf100(b.direction.all.right) : "…"}
                </td>
              </tr>
              <tr>
                <td className="text-chalk-soft leading-relaxed">Flipping a coin</td>
                <td className="text-chalk-soft text-right">50 times out of 100</td>
              </tr>
            </tbody>
          </table>
        </Panel>
        <p className="mt-3 text-sm text-chalk-soft leading-relaxed">
          These come from testing on {b?.days ?? "many"} past days, using only what was known before each
          one. Real results can be worse.
          {live && ` Since going live: ${size(live.coverage, 0)} inside the range over ${live.days} ${live.days === 1 ? "day" : "days"}.`}
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-chalk">What we can&apos;t do</h2>
        <ul className="mt-3 space-y-3 text-[15px] text-chalk-soft leading-relaxed list-disc pl-5">
          <li>See sudden news coming. On the worst day in our tests, only about 1 in 5 prices stayed inside the range.</li>
          <li>Promise a profit. Most of the overnight effect is already in the price when the market opens at 9:15 am.</li>
          <li>Tell you what to buy. This is a project for learning, not advice.</li>
        </ul>
      </section>
    </div>
  );
}
