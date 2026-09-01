"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GLOSSARY } from "../lib/glossary";

/**
 * A jargon term with its plain-English meaning attached.
 *
 * Two things drive the implementation:
 *
 * 1. It has to work by TAP, not only hover. This app is read on a phone, and a
 *    hover-only tooltip is invisible there — which would defeat the point.
 *
 * 2. The panel is rendered into document.body rather than inline. Most of these
 *    terms sit inside tables and panels with `overflow: hidden`, which would
 *    clip an inline popover. Portalling out and positioning from the trigger's
 *    bounding box avoids that entirely.
 */
export default function Term({
  k, children, className = "",
}: {
  k: keyof typeof GLOSSARY;
  children?: React.ReactNode;
  className?: string;
}) {
  const def = GLOSSARY[k];
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<
    { top: number; left: number; width: number; above: boolean } | null>(null);
  const ref = useRef<HTMLButtonElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const place = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const margin = 12;

    // innerWidth can read 0 before layout settles or in embedded contexts, and
    // an unguarded clamp then pushes the panel off-screen entirely.
    const vw = window.innerWidth || document.documentElement.clientWidth || 360;
    const vh = window.innerHeight || document.documentElement.clientHeight || 640;

    // Narrow the panel rather than overflow it on a small phone.
    const width = Math.min(288, vw - margin * 2);

    // Flip above the term when there is not room beneath it.
    const above = r.bottom + 190 > vh && r.top > 200;

    // max() outermost so a viewport narrower than the panel still clamps to
    // the left margin instead of going negative.
    const left = Math.max(
      margin,
      Math.min(r.left + r.width / 2 - width / 2, vw - width - margin)
    );
    setPos({ top: above ? r.top - 8 : r.bottom + 8, left, width, above });
  }, []);

  const show = useCallback(() => { place(); setOpen(true); }, [place]);
  const hide = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") hide(); };
    const onAway = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) hide();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onAway);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onAway);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [open, hide]);

  if (!def) return <>{children}</>;

  return (
    <>
      <button
        ref={ref}
        type="button"
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); open ? hide() : show(); }}
        aria-label={`What does ${def.term} mean?`}
        aria-expanded={open}
        className={`inline items-baseline text-left underline decoration-dotted
          decoration-chalk-dim underline-offset-[3px] hover:decoration-brass
          focus-visible:decoration-brass transition-colors cursor-help ${className}`}
      >
        {children ?? def.term}
      </button>

      {mounted && open && pos && createPortal(
        <div
          role="tooltip"
          style={{
            position: "fixed", top: pos.top, left: pos.left, width: pos.width,
            transform: pos.above ? "translateY(-100%)" : undefined,
            zIndex: 9999,
          }}
          className="rounded-xl border border-ink-500 bg-ink-900 shadow-2xl
                     shadow-black/70 p-3.5 animate-slide-down pointer-events-none"
        >
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em]
                        text-brass mb-1.5">
            {def.term}
          </p>
          <p className="text-[12px] text-chalk leading-relaxed">{def.short}</p>
          {def.more && (
            <p className="text-[11px] text-chalk-faint leading-relaxed mt-2 pt-2
                          border-t border-ink-600">
              {def.more}
            </p>
          )}
        </div>,
        document.body
      )}
    </>
  );
}

/** A label that is itself a defined term — the common case for stat tiles. */
export function TermLabel({
  k, text, className = "",
}: { k: keyof typeof GLOSSARY; text?: string; className?: string }) {
  return (
    <span className={`label ${className}`}>
      <Term k={k}>{text ?? GLOSSARY[k]?.term ?? k}</Term>
    </span>
  );
}
