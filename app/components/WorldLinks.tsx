"use client";

import { Globe } from "lucide-react";
import { pct, type NewsStreams, type WorldLink } from "../lib/api";
import { Panel, PanelHead, Skeleton } from "./ui";
import Term from "./Term";

const size = (n: number) => `${(Math.abs(n) * 100).toFixed(1)}%`;

/** How far the world price itself has moved lately, in its own units. */
function weekMove(l: WorldLink) {
  if (l.week_move == null) return null;
  const moved = l.in_points
    ? `${Math.abs(l.week_move).toFixed(2)} points` : size(l.week_move);
  if (Math.abs(l.week_move) < (l.in_points ? 0.005 : 0.0005)) return "Flat this past week";
  return `${l.week_move > 0 ? "Up" : "Down"} ${moved} this past week`;
}

function Row({ l }: { l: WorldLink }) {
  const good = l.effect > 0;
  return (
    <li className="px-5 py-3.5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[12.5px] text-chalk-soft leading-snug">
          When <span className="text-chalk font-semibold">{l.label.toLowerCase().replace("us ", "US ")}</span>{" "}
          {l.when}, {l.basis === "stock" ? "this stock" : "its industry"} has usually
          done {good ? "better" : "worse"} than other stocks.
        </p>
        <p className="text-[10.5px] text-chalk-dim mt-1">{weekMove(l)}</p>
      </div>
      <span className={`num text-sm font-bold shrink-0 ${good ? "text-up" : "text-down"}`}>
        {pct(l.effect, 1)}
      </span>
    </li>
  );
}

/** World events measured to move this stock, or a plain statement of none. */
export default function WorldLinksPanel({ data }: { data: NewsStreams | null }) {
  const links = data?.links ?? [];
  return (
    <Panel className="overflow-hidden">
      <PanelHead icon={Globe} title="World events that move this stock" />
      {!data ? (
        <div className="p-5"><Skeleton className="h-16" /></div>
      ) : links.length ? (
        <ul className="divide-y divide-ink-600">
          {links.map((l) => <Row key={l.factor} l={l} />)}
        </ul>
      ) : (
        <p className="px-5 py-4 text-[12px] text-chalk-faint leading-relaxed">
          None found. Oil, gold, copper, gas, the dollar, US interest rates and US tech
          shares were all checked, and this stock has not reliably followed any of them.
        </p>
      )}
      <p className="px-5 py-3 border-t border-ink-600 text-[10px] text-chalk-dim leading-relaxed">
        <Term k="worldLink">Measured</Term> on five years of weekly prices. This is what
        usually happened, not a forecast. War and interest rates mostly move the whole
        market together, so they are not listed for single stocks.
      </p>
    </Panel>
  );
}
