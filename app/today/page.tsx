"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight, CircleAlert, CircleCheck, Clock, Gauge,
  Info, Layers, Target, TrendingUp,
} from "lucide-react";
import { api, type Digest, type DigestItem } from "../lib/api";
import { Panel, PanelHead, Skeleton } from "../components/ui";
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
          <span className="w-1.5 h-1.5 rounded-full shrink-0 ${s.dot}"
                style={{ background: "currentColor" }} />
          <span className={`font-semibold text-[13.5px] text-chalk`}>{item.title}</span>
        </span>
        <span className="block text-[12px] text-chalk-soft leading-relaxed">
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
          <p className="text-sm font-semibold text-chalk mb-1">Can&apos;t reach the engine</p>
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
          Today
        </h1>
        <p className="mt-2 text-sm text-chalk-soft leading-relaxed">
          {d
            ? d.quiet
              ? "Nothing needs a decision from you."
              : `${d.needs_attention} thing${d.needs_attention === 1 ? "" : "s"} to look at.`
            : "Checking…"}
          {d?.as_of && (
            <span className="text-chalk-dim"> Data current to {d.as_of}.</span>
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
                  Nothing needs your attention
                </p>
                <p className="text-[12px] text-chalk-soft leading-relaxed">
                  {d.tracking_positions === null
                    ? "The nightly job ran."
                    : "No sell signals on your holdings, no broken cases, and the nightly job ran."}{" "}
                  This is the normal state — the ranking is built on{" "}
                  <Term k="momentum">12-month momentum</Term>, which barely
                  moves overnight by design.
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
                {actions.length ? "Also worth knowing" : "Status"}
              </h2>
              <div className="space-y-3">
                {rest.map((i, n) => <Item key={n} item={i} />)}
              </div>
            </section>
          )}

          {d.tracking_positions === null && (
            <p className="text-[12px] text-chalk-faint leading-relaxed animate-fade-up">
              Alerts about your own holdings are private and not shown here.{" "}
              <Link href="/portfolio" className="text-brass hover:text-brass-bright transition-colors">
                Unlock them on the Portfolio page
              </Link>.
            </p>
          )}

          {d.tracking_positions === 0 && (
            <Panel className="p-5 animate-fade-up">
              <p className="text-[12px] text-chalk-soft leading-relaxed">
                You aren&apos;t tracking any holdings yet, so this page can only
                report on the engine itself. Record what you own and it will also
                watch your{" "}
                <Term k="trailingStop">trailing stops</Term>,{" "}
                <Term k="falsifier">what would prove each case wrong</Term>, and
                the <Term k="ltcg">long-term tax boundary</Term>.
              </p>
              <Link href="/portfolio"
                className="inline-flex items-center gap-1.5 mt-3 px-3.5 py-2 rounded-lg
                           bg-brass text-ink text-xs font-bold hover:bg-brass-bright
                           transition-colors">
                Open portfolio <ArrowUpRight size={13} />
              </Link>
            </Panel>
          )}

          <p className="text-[10px] text-chalk-dim leading-relaxed pt-2">
            Updated after the nightly job. This page stays quiet on purpose —
            it speaks when a rule fires, a case breaks, predictions get scored,
            or the pipeline fails.
          </p>
        </div>
      )}
    </div>
  );
}
