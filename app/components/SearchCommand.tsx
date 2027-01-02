"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CornerDownLeft, Loader2, Search } from "lucide-react";
import { api, withNS } from "../lib/api";

type Entry = { ticker: string; sector: string; name: string };

/** Search across the universe. Cmd/Ctrl-K opens it, arrows move, Enter goes. */
export default function SearchCommand({ hotkey = true, placeholder = "Search any company…" }: { hotkey?: boolean; placeholder?: string }) {
  const router = useRouter();
  const [universe, setUniverse] = useState<Entry[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [busy, setBusy] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.marketStructure()
      .then((r) => {
        const list: Entry[] = [];
        for (const [sector, tickers] of Object.entries(r.sectors ?? {}))
          for (const t of tickers) list.push({ ticker: t, sector, name: r.names?.[t] ?? "" });
        // The API merges the NSE list with the registry, so dedupe.
        const seen = new Set<string>();
        setUniverse(list.filter((e) => !seen.has(e.ticker) && seen.add(e.ticker)));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); inputRef.current?.focus(); setOpen(true);
      }
      if (e.key === "Escape") { setOpen(false); inputRef.current?.blur(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const results = useMemo(() => {
    const term = q.trim().toUpperCase();
    if (!term) return [];
    const starts: Entry[] = [], contains: Entry[] = [];
    for (const e of universe) {
      const bare = e.ticker.replace(".NS", "");
      const name = e.name.toUpperCase();
      if (bare.startsWith(term) || name.startsWith(term)) starts.push(e);
      else if (bare.includes(term) || name.includes(term) || e.sector.toUpperCase().includes(term)) contains.push(e);
      if (starts.length > 8) break;
    }
    return [...starts, ...contains].slice(0, 8);
  }, [q, universe]);

  useEffect(() => setCursor(0), [q]);

  const go = (ticker: string) => {
    setBusy(true); setOpen(false); setQ("");
    router.push(`/stock/${encodeURIComponent(ticker)}`);
    setTimeout(() => setBusy(false), 600);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (results[cursor]) go(results[cursor].ticker);
      else if (q.trim()) go(withNS(q));
    }
  };

  return (
    <div ref={boxRef} className="relative flex-1 max-w-xl">
      <div className={`flex items-center gap-2.5 h-10 px-3.5 rounded-xl border bg-ink-800/70
        transition-colors duration-200 ${open ? "border-brass/50" : "border-ink-600 hover:border-ink-500"}`}>
        {busy
          ? <Loader2 size={15} className="text-brass animate-spin shrink-0" />
          : <Search size={15} className="text-chalk-faint shrink-0" />}
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label="Search companies"
          className="flex-1 bg-transparent outline-none text-sm text-chalk placeholder:text-chalk-dim min-w-0"
        />
        {hotkey && <kbd className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-ink-600
                        bg-ink-900 font-mono text-[12px] text-chalk-dim shrink-0">⌘K</kbd>}
      </div>

      {open && q.trim() && (
        <div className="absolute top-12 inset-x-0 z-50 rounded-xl border border-ink-500 bg-ink-900
                        overflow-hidden animate-slide-down shadow-2xl shadow-black/60">
          {results.length > 0 ? (
            <ul className="max-h-80 overflow-y-auto py-1.5">
              {results.map((r, i) => (
                <li key={r.ticker}>
                  <button
                    onMouseEnter={() => setCursor(i)}
                    onClick={() => go(r.ticker)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors
                      ${i === cursor ? "bg-ink-700" : "hover:bg-ink-800"}`}>
                    <span className="w-7 h-7 rounded-lg bg-ink-700 border border-ink-600
                                     grid place-items-center shrink-0">
                      <Building2 size={13} className="text-chalk-faint" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-semibold text-chalk truncate">
                        {r.name || r.ticker.replace(".NS", "")}
                      </span>
                      <span className="block text-[13px] text-chalk-dim truncate">
                        {r.ticker.replace(".NS", "")} · {r.sector}
                      </span>
                    </span>
                    {i === cursor && <CornerDownLeft size={13} className="text-brass shrink-0" />}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <button onClick={() => go(withNS(q))}
                    className="w-full px-4 py-3.5 text-left hover:bg-ink-800 transition-colors">
              <span className="text-xs text-chalk-faint">
                Not one of the companies we follow. Try{" "}
                <span className="font-mono text-brass">{withNS(q)}</span> anyway
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
