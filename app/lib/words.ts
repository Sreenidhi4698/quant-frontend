/**
 * Turning the engine's numbers into sentences.
 *
 * Written for someone who has never bought a share. If a sentence here needs a
 * word explained, the sentence is wrong.
 */
import { inr, type Driver, type Lean, type MorningRecord } from "./api";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Monday 4 January", without the time zone moving it a day. */
export const longDay = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};

/** The next weekday after a session. Holidays are not known here. */
export const nextWeekday = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() % 6 === 0);
  return d.toISOString().slice(0, 10);
};

export const size = (n: number, dp = 1) => `${Math.abs(n * 100).toFixed(dp)}%`;

/** Paise only matter for cheap shares. */
export const rupees = (n: number) => inr(n, n >= 100 ? 0 : 2);

export const outOf100 = (n: number) => `${Math.round(n * 100)} times out of 100`;

export const LEAN: Record<Lean, { up: string; down: string; tone: "up" | "down" | "neutral" }> = {
  clear: { up: "Likely to rise", down: "Likely to fall", tone: "up" },
  slight: { up: "Slightly more likely to rise", down: "Slightly more likely to fall", tone: "up" },
  none: { up: "Could go either way", down: "Could go either way", tone: "neutral" },
};

export const leanWords = (lean: Lean, expected: number) =>
  LEAN[lean][expected >= 0 ? "up" : "down"];

export const leanTone = (lean: Lean, expected: number) =>
  lean === "none" ? "neutral" as const : expected >= 0 ? "up" as const : "down" as const;

/** How far to trust a lean, from how often leans like it were right. */
export const trust = (lean: Lean, r: MorningRecord) => {
  const d = r.direction[lean];
  if (lean === "none" || d.right == null) {
    return "Nothing that happened overnight points clearly up or down, so treat this as a coin flip.";
  }
  return `In our tests, predictions like this got the direction right ${outOf100(d.right)}. ` +
    `A coin flip gets 50. ${lean === "slight" ? "So this is only a small hint." : "Useful, but often wrong."}`;
};

/** One reason, as a sentence about what happened and one about what it means. */
export function reason(d: Driver): { happened: string; means: string } {
  const thing = d.key === "us" ? "US share prices" : "The price of oil";
  if (!d.traded) {
    return { happened: `${d.key === "us" ? "US markets were" : "The oil market was"} closed for a holiday.`,
      means: "So there is no signal from this today." };
  }
  const flat = Math.abs(d.move) < 0.001;
  const rose = d.move > 0;
  const happened = flat ? `${thing} barely changed.` : `${thing} ${rose ? "rose" : "fell"} ${size(d.move)}.`;
  const push = Math.abs(d.effect) < 0.0005 ? null : d.effect > 0 ? "up" : "down";
  if (!push) return { happened, means: "Too small to make much difference here." };
  if (d.key === "oil") {
    return { happened, means: (rose === (push === "down"))
      ? `India buys most of its oil from abroad, so ${rose ? "dearer" : "cheaper"} oil usually ${rose ? "hurts" : "helps"} share prices a little.`
      : `On recent form, this points slightly ${push}.` };
  }
  return { happened, means: flat || rose === (push === "up")
    ? `When US prices ${push === "up" ? "rise" : "fall"}, Indian prices usually open ${push === "up" ? "higher" : "lower"} the next morning.`
    : `But other overnight signs, such as Indian shares traded in New York, pointed the other way. Together they point ${push}.` };
}

export const tone = (s: number | null | undefined) =>
  s == null ? null : s > 0.15 ? "Good news" : s < -0.15 ? "Bad news" : "Neutral";

/** The engine writes its evidence for analysts. Same facts, everyday words. */
const PLAIN: [RegExp, string][] = [
  [/^Ranked #(\d+) of (\d+) on 12-month momentum/, "Number $1 of $2 for how steadily the price has risen this past year"],
  [/^Decile (\d+) of 10/, "In group $1 of 10, where 10 is the strongest"],
  [/^12-1 momentum (\S+)%/, "Price change over the past year, leaving out the last month: $1%"],
  [/^Stocks ranked here historically returned (\S+) over (\d+) days, positive (\d+)% of the time/,
    "Companies in this group have on average moved $1 in $2 days, and $3 in 100 went up"],
  [/^P\/E ([\d.]+)/, "Costs $1 times what it earns in a year"],
  [/^Forward P\/E ([\d.]+)/, "Costs $1 times what it is expected to earn next year"],
  [/^Price\/book ([\d.]+)/, "Costs $1 times the value of what it owns"],
  [/^PEG ([\d.]+)/, "Price compared with growth: $1"],
  [/^Return on equity (\S+)%/, "Earns $1% a year on its owners' money"],
  [/^Net margin (\S+)%/, "Keeps $1% of its sales as profit"],
  [/^Operating margin (\S+)%/, "Keeps $1% of its sales after running costs"],
  [/^Debt\/equity ([\d.]+)/, "Owes ₹$1 for every ₹100 its owners have put in"],
  [/^Debt\/equity rises above ([\d.]+) \(currently ([\d.]+)\)/, "It owes more than ₹$1 for every ₹100 its owners have put in (now ₹$2)"],
  [/^Revenue growth turns negative \(currently (\S+)%\)/, "Its sales start to shrink (now $1%)"],
  [/^Revenue growth (\S+)%/, "Sales changed by $1% in a year"],
  [/^Earnings growth (\S+)%/, "Profit changed by $1% in a year"],
  [/^(\d+)% below its 52-week high of/, "$1% below its highest price in a year,"],
  [/^(\d+)% above its 52-week low of/, "$1% above its lowest price in a year,"],
  [/^Typical daily range (\S+)% of price/, "On a normal day its price moves within a $1% band"],
  [/^Beta [\d.-]+ — (more|less) volatile than the market/, "Swings $1 than the market as a whole"],
  [/^Price closes below (₹[\d,.]+) .*/, "The price ends a day below $1, a much bigger fall than usual"],
  [/^Momentum ranking decays to decile 3 or below.*/, "It drops into the weakest three groups of ten"],
  [/^Price falls 15% to (₹[\d,.]+) .*/, "The price falls 15%, to $1, with no news to explain it"],
  [/of its sector$/, "of its industry"],
  [/ — /, ": "],
];
export const plain = (text: string) => PLAIN.reduce((t, [from, to]) => t.replace(from, to), text);
