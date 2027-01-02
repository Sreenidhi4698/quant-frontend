"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight, CircleAlert, CircleCheck, Clock, Gauge,
  Info, Layers, Target,
} from "lucide-react";
import { api, type Digest, type DigestItem } from "../lib/api";
import { longDay } from "../lib/words";
import { Panel, Skeleton } from "../components/ui";
import Term from "../components/Term";

const KIND_ICON: Record<string, React.ElementType> = {
  exit: Target, thesis: CircleAlert, scorecard: Gauge,
  ranking: Layers, pipeline: Clock,
};

const SEVERITY = {
  action: {
    ring: "border-down/40 bg-down-wash", dot: "bg-down",
    label: "Needs a decision", text: "text-down",
  },
  info: {
    ring: "border-brass/30 bg-brass-wash", dot: "bg-brass",
    label: "Worth knowing", text: "text-brass",
  },
  ok: {
    ring: "border-ink-600 bg-ink-800/60", dot: "bg-chalk-dim",
    label: "All quiet", text: "text-chalk-faint",
  },
} as const;

function Item({ item }: { item: DigestItem }) {
  const s = SEVERITY[item.severity];
  const Icon = KIND_ICON[item.kind] ?? Info;
  const body = (
    <div className={`flex items-start gap-3.5 p-4 rounded-xl border transition-colors
                     ${s.ring} ${item.href ? "hover:border-ink-500" : ""}`}>
      <span className="w-8 h-8 rounded-lg bg-ink-900/60 border border-ink-600
                       grid place-items-center shrink-0">
        <Icon size={14} className={s.text} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 mb-1">
                    <span className={`font-semibold text-[14px] text-chalk`}>{item.title}</span>
        </span>
        <span className="block text-[13.5px] text-chalk-soft leading-relaxed">
          {item.detail}
        </span>
      </span>
      {item.href && (
        <ArrowUpRight size={14} className="text-chalk-dim shrink-0 mt-1" />
      )}
    </div>
  );
  return item.href
    ? <Link href={item.href} className="block group">{body}</Link>
    : body;
}

export default function Today() {
  const [d, setD] = useState<Digest | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api.today().then(setD).catch((e) => setErr(e.message));
  }, []);

  if (err) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-3xl mx-auto">
        <Panel className="p-6">
          <p className="text-sm font-semibold text-chalk mb-1">We can&apos;t load this right now</p>
          <p className="text-xs text-chalk-faint leading-relaxed">{err}</p>
        </Panel>
      </div>
    );
  }

  const actions = d?.items.filter((i) => i.severity === "action") ?? [];
  const rest = d?.items.filter((i) => i.severity !== "action") ?? [];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-3xl mx-auto">
      <header className="mb-7 animate-fade-up">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-chalk">
          Updates
        </h1>
        <p className="mt-2 text-sm text-chalk-soft leading-relaxed">
          {d
            ? d.quiet
              ? "What changed since yesterday. Everything is running normally."
              : `${d.needs_attention} thing${d.needs_attention === 1 ? "" : "s"} to look at.`
            : "Checking…"}
          {d?.as_of && (
            <span className="text-chalk-dim"> Prices are up to {longDay(d.as_of)}.</span>
          )}
        </p>
      </header>

      {!d ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {d.quiet && (
            <div className="flex items-start gap-3.5 p-5 rounded-xl border
                            border-up/25 bg-up-wash animate-fade-up">
              <CircleCheck size={16} className="text-up mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-chalk mb-1">
                  All is well
                </p>
                <p className="text-[13.5px] text-chalk-soft leading-relaxed">
                  {d.tracking_positions === null
                    ? "Last night's update ran."
                    : "Nothing to act on in your shares, and last night's update ran."}{" "}
                  Most days look like this.
                </p>
              </div>
            </div>
          )}

          {actions.length > 0 && (
            <section className="animate-fade-up">
              <h2 className="label mb-3">Needs a decision</h2>
              <div className="space-y-3">
                {actions.map((i, n) => <Item key={n} item={i} />)}
              </div>
            </section>
          )}

          {rest.length > 0 && (
            <section className="animate-fade-up">
              <h2 className="label mb-3">
                {actions.length ? "Also worth knowing" : "What changed"}
              </h2>
              <div className="space-y-3">
                {rest.map((i, n) => <Item key={n} item={i} />)}
              </div>
            </section>
          )}

          {d.tracking_positions === null && (
            <p className="text-[13.5px] text-chalk-faint leading-relaxed animate-fade-up">
              Alerts about shares you own are private.{" "}
              <Link href="/portfolio" className="text-brass hover:text-brass-bright transition-colors">
                Unlock them on the My shares page
              </Link>.
            </p>
          )}

          {d.tracking_positions === 0 && (
            <Panel className="p-5 animate-fade-up">
              <p className="text-[13.5px] text-chalk-soft leading-relaxed">
                You haven&apos;t added any shares you own. Add them and this page will also tell
                you when one may be worth selling, and when <Term k="ltcg">lower tax</Term> applies.
              </p>
              <Link href="/portfolio"
                className="inline-flex items-center gap-1.5 mt-3 px-3.5 py-2 rounded-lg
                           bg-brass text-ink text-xs font-bold hover:bg-brass-bright
                           transition-colors">
                Add my shares <ArrowUpRight size={13} />
              </Link>
            </Panel>
          )}

          <p className="text-[12px] text-chalk-dim leading-relaxed pt-2">
            Updated every evening.
          </p>
        </div>
      )}
    </div>
  );
}
