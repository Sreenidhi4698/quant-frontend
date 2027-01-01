"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase, Clock, Lock, PieChart as PieIcon, Scale, TrendingUp, Wallet,
} from "lucide-react";
import {
  Cell, Pie, PieChart, ResponsiveContainer, Tooltip,
} from "recharts";
import {
  api, compactInr, inr, pct, writeKey, WriteKeyError,
  type ExitReview, type PortfolioSummary, type Position, type RealisedRow,
} from "../lib/api";
import {
  Chip, CountUp, Delta, Empty, Panel, PanelHead, Skeleton, Stat,
} from "../components/ui";
import ExitReviewPanel from "../components/ExitReview";
import KeyPrompt from "../components/KeyPrompt";
import Term from "../components/Term";
import TradeForm from "../components/TradeForm";

const SLICE = ["#E0A548", "#3FB98C", "#6B9BD1", "#C98BC0", "#E5915A", "#7FB8A4"];

export default function Portfolio() {
  const [positions, setPositions] = useState<Position[] | null>(null);
  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [realised, setRealised] = useState<RealisedRow[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [exits, setExits] = useState<ExitReview | null>(null);
  const [locked, setLocked] = useState<WriteKeyError | null>(null);

  // Hoisted out of the effect so recording a trade can replay it. Every number
  // on this page is derived from the transaction list, so one new transaction
  // invalidates all of them, not just the holdings table.
  const load = useCallback(() => {
    api.positions()
      .then((r) => { setLocked(null); setPositions(r.positions); setWarnings(r.warnings ?? []); })
      // Locked is not empty: saying "no positions" to someone who simply has not
      // entered the key would read as their history having vanished.
      .catch((e) => (e instanceof WriteKeyError ? setLocked(e) : setPositions([])));
    api.portfolioSummary().then(setSummary).catch(() => setSummary(null));
    api.realised().then((r) => setRealised(r.realised ?? [])).catch(() => setRealised([]));
    api.exitReview().then(setExits)
      .catch(() => setExits({ positions: [], policy: {}, note: "" }));
  }, []);

  useEffect(() => { load(); }, [load]);

  const allocation = useMemo(
    () => (positions ?? [])
      .filter((p) => p.market_value)
      .map((p) => ({ name: p.ticker.replace(".NS", ""), value: p.market_value ?? 0 })),
    [positions]
  );

  const tax = useMemo(() => {
    const stcg = realised.filter((r) => r.term === "STCG").reduce((a, r) => a + r.gain, 0);
    const ltcg = realised.filter((r) => r.term === "LTCG").reduce((a, r) => a + r.gain, 0);
    return { stcg, ltcg };
  }, [realised]);

  const empty = positions !== null && positions.length === 0;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-[1400px] mx-auto">
      <header className="mb-7 animate-fade-up">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-chalk">Portfolio</h1>
        <p className="mt-2 text-sm text-chalk-soft max-w-2xl leading-relaxed">
          <Term k="costBasis">Cost basis</Term>, P&amp;L and tax lots, derived <Term k="fifo">FIFO</Term> from your transaction history.
        </p>
      </header>

      {locked ? (
        <Panel className="animate-fade-up">
          <Empty icon={Lock} title="Your portfolio is private"
            body={writeKey.has() || !locked.recoverable ? locked.message
              : "Only you can see what you hold. Enter your key once on this device to open it."} />
          {locked.recoverable && (
            <div className="px-6 pb-8 max-w-md mx-auto">
              <KeyPrompt onSaved={load} />
            </div>
          )}
        </Panel>
      ) : empty ? (
        <Panel className="animate-fade-up">
          <Empty icon={Briefcase} title="No positions recorded"
            body="Transactions are the only stored truth here — positions, cost basis and tax terms are all derived by replaying them, so a correction later fixes every past number." />
          <div className="px-6 pb-8 max-w-md mx-auto">
            <TradeForm onRecorded={load} onForget={load} />
            <p className="mt-3 text-[10px] text-chalk-dim leading-relaxed">
              A sell larger than your holding is rejected at entry rather than silently
              corrupting the numbers downstream.
            </p>
          </div>
        </Panel>
      ) : (
        <>
          {/* Summary */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 stagger">
            <Stat accent label="Market value"
              value={summary ? <CountUp value={summary.market_value} format={compactInr} /> : <Skeleton className="h-6 w-24" />}
              delta={summary ? <Delta value={summary.unrealised_pct} format={(n) => pct(n)} size="sm" /> : undefined}
              hint={summary ? `${compactInr(summary.invested_capital)} invested` : undefined} />
            <Stat label={<Term k="unrealised">Unrealised P&L</Term>}
              value={summary
                ? <span className={summary.unrealised_pnl >= 0 ? "text-up" : "text-down"}>
                    <CountUp value={summary.unrealised_pnl} format={compactInr} />
                  </span>
                : <Skeleton className="h-6 w-24" />}
              hint="Open positions only" />
            <Stat label={<Term k="realised">Realised P&L</Term>}
              value={summary
                ? <span className={summary.realised_pnl >= 0 ? "text-up" : "text-down"}>
                    <CountUp value={summary.realised_pnl} format={compactInr} />
                  </span>
                : <Skeleton className="h-6 w-24" />}
              hint={`${realised.length} closed lot${realised.length === 1 ? "" : "s"}`} />
            <Stat label="Positions"
              value={summary ? summary.open_positions : <Skeleton className="h-6 w-10" />}
              hint="Open holdings" />
          </section>

          {warnings.length > 0 && (
            <div className="mb-5 p-3.5 rounded-xl border border-down/35 bg-down-wash animate-fade-up">
              {warnings.map((w, i) => (
                <p key={i} className="text-xs text-down">{w}</p>
              ))}
            </div>
          )}

          <div className="grid lg:grid-cols-3 gap-5">
            {/* Holdings */}
            <Panel className="lg:col-span-2 overflow-hidden animate-fade-up">
              <PanelHead icon={Wallet} title="Holdings" />
              {positions === null ? (
                <div className="p-5 space-y-2.5">
                  {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-11" />)}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink-600">
                        <th className="label px-4 py-3 text-left">Asset</th>
                        <th className="label px-4 py-3 text-right">Qty</th>
                        <th className="label px-4 py-3 text-right"><Term k="costBasis">Avg cost</Term></th>
                        <th className="label px-4 py-3 text-right">Last</th>
                        <th className="label px-4 py-3 text-right">Value</th>
                        <th className="label px-4 py-3 text-right">P&amp;L</th>
                        <th className="label px-4 py-3 text-right"><Term k="ltcg">Tax</Term></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink-600">
                      {positions.map((p) => (
                        <tr key={p.ticker} className="group hover:bg-ink-700/45 transition-colors">
                          <td className="px-4 py-3">
                            <Link href={`/stock/${encodeURIComponent(p.ticker)}`}
                              className="font-mono text-[13px] font-bold text-chalk hover:text-brass transition-colors">
                              {p.ticker.replace(".NS", "")}
                            </Link>
                            <div className="text-[10px] text-chalk-dim mt-0.5">since {p.oldest_buy}</div>
                          </td>
                          <td className="px-4 py-3 text-right num text-xs text-chalk-soft">{p.quantity}</td>
                          <td className="px-4 py-3 text-right num text-xs text-chalk-soft">{inr(p.avg_cost)}</td>
                          <td className="px-4 py-3 text-right num text-xs text-chalk-soft">{inr(p.last_price)}</td>
                          <td className="px-4 py-3 text-right num text-xs font-semibold text-chalk">
                            {compactInr(p.market_value)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Delta value={p.unrealised_pct} format={(n) => pct(n)} size="sm" showIcon={false} />
                            <div className="num text-[10px] text-chalk-dim mt-0.5">
                              {compactInr(p.unrealised_pnl)}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {p.short_term_qty === 0
                              ? <Chip tone="up">LTCG</Chip>
                              : <span className="inline-flex flex-col items-end gap-1">
                                  <Chip tone="neutral">STCG</Chip>
                                  {p.next_ltcg_date && (
                                    <span className="num text-[9px] text-chalk-dim">
                                      → {p.next_ltcg_date}
                                    </span>
                                  )}
                                </span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <div className="space-y-5">
              <div className="animate-fade-up">
                <TradeForm onRecorded={load} onForget={load} held={(positions ?? []).map((p) => p.ticker)} />
              </div>

              {/* Exit review — the panel you act on */}
              <div className="animate-fade-up">
                <ExitReviewPanel data={exits} />
              </div>

              {/* Allocation */}
              <Panel className="overflow-hidden animate-fade-up">
                <PanelHead icon={PieIcon} title="Allocation" />
                <div className="p-5">
                  {allocation.length > 0 ? (
                    <>
                      <div className="h-44 relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={allocation} dataKey="value" nameKey="name"
                                 cx="50%" cy="50%" innerRadius={52} outerRadius={76}
                                 paddingAngle={3} stroke="none" animationDuration={700}>
                              {allocation.map((_, i) => (
                                <Cell key={i} fill={SLICE[i % SLICE.length]} />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={((v: unknown) => inr(Number(v))) as never}
                              contentStyle={{
                                backgroundColor: "#12171d", border: "1px solid #33404d",
                                borderRadius: 10, fontSize: 12,
                              }} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 grid place-items-center pointer-events-none">
                          <div className="text-center">
                            <div className="num text-lg font-bold text-chalk">{allocation.length}</div>
                            <div className="label">holdings</div>
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 space-y-1.5">
                        {allocation.slice(0, 6).map((a, i) => (
                          <div key={a.name} className="flex items-center gap-2 text-[11px]">
                            <span className="w-2 h-2 rounded-sm shrink-0"
                                  style={{ background: SLICE[i % SLICE.length] }} />
                            <span className="font-mono text-chalk-soft flex-1 truncate">{a.name}</span>
                            <span className="num text-chalk-dim">{compactInr(a.value)}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : <Skeleton className="h-44" />}
                </div>
              </Panel>

              {/* Tax */}
              <Panel className="overflow-hidden animate-fade-up">
                <PanelHead icon={Scale} title="Realised gains by term" />
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="label mb-1.5"><Term k="stcg">Short term</Term></div>
                      <div className={`num text-lg font-bold ${tax.stcg >= 0 ? "text-up" : "text-down"}`}>
                        {compactInr(tax.stcg)}
                      </div>
                      <div className="text-[10px] text-chalk-dim mt-0.5">≤ 12 months</div>
                    </div>
                    <div>
                      <div className="label mb-1.5"><Term k="ltcg">Long term</Term></div>
                      <div className={`num text-lg font-bold ${tax.ltcg >= 0 ? "text-up" : "text-down"}`}>
                        {compactInr(tax.ltcg)}
                      </div>
                      <div className="text-[10px] text-chalk-dim mt-0.5">&gt; 12 months</div>
                    </div>
                  </div>
                  <p className="text-[10px] text-chalk-dim leading-relaxed pt-3 hairline">
                    Holding periods are counted in calendar months, not 365 days. Confirm current
                    rates and the annual LTCG exemption before filing.
                  </p>
                </div>
              </Panel>
            </div>
          </div>

          {/* Closed lots */}
          {realised.length > 0 && (
            <Panel className="mt-5 overflow-hidden animate-fade-up">
              <PanelHead icon={Clock} title="Closed lots" />
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink-600">
                      <th className="label px-4 py-3 text-left">Asset</th>
                      <th className="label px-4 py-3 text-left">Held</th>
                      <th className="label px-4 py-3 text-right">Qty</th>
                      <th className="label px-4 py-3 text-right">In</th>
                      <th className="label px-4 py-3 text-right">Out</th>
                      <th className="label px-4 py-3 text-right">Gain</th>
                      <th className="label px-4 py-3 text-right">Term</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-600">
                    {realised.map((r, i) => (
                      <tr key={i} className="hover:bg-ink-700/45 transition-colors">
                        <td className="px-4 py-2.5 font-mono text-[13px] font-semibold text-chalk">
                          {r.ticker.replace(".NS", "")}
                        </td>
                        <td className="px-4 py-2.5 num text-[11px] text-chalk-dim">
                          {r.buy_date} → {r.sell_date} ({r.holding_days}d)
                        </td>
                        <td className="px-4 py-2.5 text-right num text-xs text-chalk-soft">{r.quantity}</td>
                        <td className="px-4 py-2.5 text-right num text-xs text-chalk-soft">{inr(r.buy_price)}</td>
                        <td className="px-4 py-2.5 text-right num text-xs text-chalk-soft">{inr(r.sell_price)}</td>
                        <td className={`px-4 py-2.5 text-right num text-xs font-semibold
                          ${r.gain >= 0 ? "text-up" : "text-down"}`}>{inr(r.gain)}</td>
                        <td className="px-4 py-2.5 text-right">
                          <Chip tone={r.term === "LTCG" ? "up" : "neutral"}>{r.term}</Chip>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </>
      )}
    </div>
  );
}
