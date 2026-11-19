"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, KeyRound, Loader2, Plus, X } from "lucide-react";
import { api, inr, withNS, writeKey, WriteKeyError, type TradeInput } from "../lib/api";
import { Panel, PanelHead } from "./ui";
import Term from "./Term";

/**
 * Recording a trade.
 *
 * This replaces `portfolio.py --buy` on the command line, which stops being
 * reachable once the backend is no longer on a machine the user sits at.
 *
 * Transactions are the only stored truth in the portfolio — positions, cost
 * basis and tax terms are all replayed from them — so the form is deliberately
 * fussy: it validates before sending, shows the cash total it is about to
 * commit, and makes the user confirm a sell, because a sell is the entry that
 * closes tax lots and cannot be guessed back from the numbers it produces.
 */

const todayISO = () => {
  // Local date, not toISOString(): that converts to UTC first, so an evening
  // trade in IST would be filed under the previous day.
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

type Props = {
  /** Called after a trade is accepted, so the page can refetch. */
  onRecorded?: () => void;
  /** Tickers already held — offered as suggestions for a sell. */
  held?: string[];
};

export default function TradeForm({ onRecorded, held = [] }: Props) {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [ticker, setTicker] = useState("");
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [date, setDate] = useState(todayISO());
  const [fees, setFees] = useState("");
  const [notes, setNotes] = useState("");

  const [keyInput, setKeyInput] = useState("");
  const [needsKey, setNeedsKey] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setNeedsKey(!writeKey.has());
      // Focus the ticker field, but not on a touch keyboard where it would
      // shove the form off screen the moment it opens.
      if (window.matchMedia("(pointer: fine)").matches) firstField.current?.focus();
    }
  }, [open]);

  // Escape closes, as it does for the command palette.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") reset(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const nQty = Number(qty);
  const nPrice = Number(price);
  const nFees = fees === "" ? 0 : Number(fees);

  // Mirrors the server's own validation so the common mistakes are caught
  // before a round trip. The server still re-checks; this is for speed of
  // feedback, not for safety.
  const problems = useMemo(() => {
    const p: Record<string, string> = {};
    if (!ticker.trim()) p.ticker = "Required";
    if (!qty) p.qty = "Required";
    else if (!Number.isFinite(nQty) || nQty <= 0) p.qty = "Must be greater than zero";
    if (!price) p.price = "Required";
    else if (!Number.isFinite(nPrice) || nPrice < 0) p.price = "Cannot be negative";
    if (fees !== "" && (!Number.isFinite(nFees) || nFees < 0)) p.fees = "Cannot be negative";
    if (!date) p.date = "Required";
    else if (date > todayISO()) p.date = "Cannot be in the future";
    return p;
  }, [ticker, qty, price, fees, date, nQty, nPrice, nFees]);

  const valid = Object.keys(problems).length === 0;
  const total = valid ? nQty * nPrice + (side === "BUY" ? nFees : -nFees) : null;

  function reset() {
    setOpen(false);
    setConfirming(false);
    setError(null);
    setDone(null);
    setTicker(""); setQty(""); setPrice(""); setFees(""); setNotes("");
    setDate(todayISO());
  }

  async function submit() {
    setBusy(true);
    setError(null);
    const payload: TradeInput = {
      ticker, txn_type: side, quantity: nQty, price: nPrice, txn_date: date,
      ...(nFees ? { fees: nFees } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };
    try {
      await api.recordTransaction(payload);
      setDone(`${side === "BUY" ? "Bought" : "Sold"} ${nQty} ${withNS(ticker)} at ${inr(nPrice)}`);
      setTicker(""); setQty(""); setPrice(""); setFees(""); setNotes("");
      setConfirming(false);
      onRecorded?.();
    } catch (e) {
      if (e instanceof WriteKeyError) {
        setError(e.message);
        // Only re-prompt if a different key could fix it. If the engine has no
        // key configured at all, asking for one again is a dead end.
        if (e.recoverable) { setNeedsKey(true); setKeyInput(""); }
      } else {
        setError(e instanceof Error ? e.message : "Could not record the trade.");
      }
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button className="btn-primary w-full" onClick={() => setOpen(true)}>
        <Plus size={14} /> Record a trade
      </button>
    );
  }

  return (
    <Panel className="overflow-hidden animate-fade-up">
      <PanelHead
        icon={Plus}
        title="Record a trade"
        right={
          <button onClick={reset} aria-label="Close"
            className="text-chalk-faint hover:text-chalk transition-colors">
            <X size={15} />
          </button>
        }
      />

      <div className="p-5 space-y-4">
        {/* Buy / sell */}
        <div className="grid grid-cols-2 gap-2">
          {(["BUY", "SELL"] as const).map((s) => (
            <button key={s} onClick={() => { setSide(s); setConfirming(false); }}
              className={`btn ${
                side === s
                  ? s === "BUY"
                    ? "bg-up-wash border border-up/50 text-up"
                    : "bg-down-wash border border-down/50 text-down"
                  : "border border-ink-600 text-chalk-faint hover:text-chalk-soft"
              }`}>
              {s === "BUY" ? "Buy" : "Sell"}
            </button>
          ))}
        </div>

        <Field label="Asset" error={problems.ticker} hint=".NS is added for you">
          <input ref={firstField} className={`field font-mono ${problems.ticker && ticker ? "field-invalid" : ""}`}
            placeholder="RELIANCE" value={ticker} list="held-tickers"
            onChange={(e) => { setTicker(e.target.value); setConfirming(false); }} />
          <datalist id="held-tickers">
            {held.map((t) => <option key={t} value={t.replace(".NS", "")} />)}
          </datalist>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantity" error={problems.qty}>
            <input className={`field num ${problems.qty && qty ? "field-invalid" : ""}`}
              type="number" inputMode="decimal" step="any" min="0" placeholder="10"
              value={qty} onChange={(e) => { setQty(e.target.value); setConfirming(false); }} />
          </Field>
          <Field label="Price" error={problems.price}>
            <input className={`field num ${problems.price && price ? "field-invalid" : ""}`}
              type="number" inputMode="decimal" step="any" min="0" placeholder="1290.00"
              value={price} onChange={(e) => { setPrice(e.target.value); setConfirming(false); }} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Trade date" error={problems.date}>
            <input className={`field num ${problems.date ? "field-invalid" : ""}`}
              type="date" max={todayISO()} value={date}
              onChange={(e) => { setDate(e.target.value); setConfirming(false); }} />
          </Field>
          <Field label="Fees" error={problems.fees} hint="Brokerage, STT, stamp duty">
            <input className={`field num ${problems.fees ? "field-invalid" : ""}`}
              type="number" inputMode="decimal" step="any" min="0" placeholder="0.00"
              value={fees} onChange={(e) => setFees(e.target.value)} />
          </Field>
        </div>

        <Field label="Note" hint="Optional — why you took this trade">
          <input className="field" placeholder="Top decile, 12-1 momentum"
            value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} />
        </Field>

        {/* The cash this commits, spelled out before it is sent. */}
        {total !== null && (
          <div className="flex items-baseline justify-between px-3.5 py-2.5 rounded-lg
                          bg-ink-900 border border-ink-600">
            <span className="label">
              {side === "BUY" ? <Term k="costBasis">Cost basis</Term> : "Net proceeds"}
            </span>
            <span className="num text-sm font-bold text-chalk">{inr(total)}</span>
          </div>
        )}

        {/* Write key — asked for only when there isn't a usable one. */}
        {needsKey && (
          <div className="p-3.5 rounded-lg border border-brass/35 bg-brass-wash space-y-2.5">
            <div className="flex items-center gap-2">
              <KeyRound size={13} className="text-brass shrink-0" />
              <span className="label text-brass">Write key</span>
            </div>
            <p className="text-[11px] text-chalk-soft leading-relaxed">
              Reading is open; writing needs the key set as <span className="num">WRITE_KEY</span> on
              the engine. It is stored in this browser only — never in the deployment, which would
              publish it to anyone who opens the site.
            </p>
            <input className="field font-mono" type="password" autoComplete="off"
              placeholder="Paste the write key" value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)} />
            <button className="btn-ghost w-full" disabled={!keyInput.trim()}
              onClick={() => { writeKey.set(keyInput); setKeyInput(""); setNeedsKey(false); setError(null); }}>
              Save key to this browser
            </button>
          </div>
        )}

        {error && (
          <p className="text-[11px] text-down leading-relaxed px-3 py-2 rounded-lg
                        border border-down/35 bg-down-wash">{error}</p>
        )}
        {done && (
          <p className="flex items-start gap-2 text-[11px] text-up leading-relaxed px-3 py-2
                        rounded-lg border border-up/35 bg-up-wash">
            <Check size={13} className="shrink-0 mt-0.5" /> {done}
          </p>
        )}

        {/* A sell closes tax lots, so it gets a second press. */}
        {confirming ? (
          <div className="space-y-2">
            <p className="text-[11px] text-chalk-soft leading-relaxed">
              Sell <span className="num font-semibold text-chalk">{nQty}</span> of{" "}
              <span className="num font-semibold text-chalk">{withNS(ticker)}</span> at{" "}
              <span className="num font-semibold text-chalk">{inr(nPrice)}</span>? This closes tax
              lots <Term k="fifo">FIFO</Term>{" "}and changes your realised P&amp;L.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-ghost" onClick={() => setConfirming(false)}>Back</button>
              <button className="btn bg-down text-chalk font-semibold hover:brightness-110"
                disabled={busy} onClick={submit}>
                {busy ? <Loader2 size={14} className="animate-spin" /> : "Confirm sell"}
              </button>
            </div>
          </div>
        ) : (
          <button
            className={side === "BUY" ? "btn-primary w-full" : "btn-ghost w-full"}
            disabled={!valid || busy || needsKey}
            onClick={() => (side === "SELL" ? setConfirming(true) : submit())}>
            {busy
              ? <><Loader2 size={14} className="animate-spin" /> Recording…</>
              : side === "BUY" ? "Record purchase" : "Review sell"}
          </button>
        )}

        {writeKey.has() && !needsKey && (
          <button
            className="w-full text-[10px] text-chalk-dim hover:text-chalk-faint transition-colors"
            onClick={() => { writeKey.clear(); setNeedsKey(true); }}>
            Forget the write key on this device
          </button>
        )}
      </div>
    </Panel>
  );
}

function Field({
  label, error, hint, children,
}: {
  label: string; error?: string; hint?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <label className="label">{label}</label>
        {error
          ? <span className="text-[10px] text-down">{error}</span>
          : hint ? <span className="text-[10px] text-chalk-dim">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}
