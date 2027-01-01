"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { writeKey } from "../lib/api";

/**
 * Asks for the owner's key and keeps it in this browser.
 *
 * One key covers both seeing holdings and recording trades, so entering it in
 * either place unlocks the other.
 */
export default function KeyPrompt({ onSaved }: { onSaved: () => void }) {
  const [value, setValue] = useState("");

  return (
    <form
      className="p-3.5 rounded-lg border border-brass/35 bg-brass-wash space-y-2.5 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        writeKey.set(value);
        setValue("");
        onSaved();
      }}>
      <div className="flex items-center gap-2">
        <KeyRound size={13} className="text-brass shrink-0" />
        <label htmlFor="owner-key" className="label text-brass">Write key</label>
      </div>
      <p className="text-[11px] text-chalk-soft leading-relaxed">
        Your holdings are private. Paste the key set as <span className="num">WRITE_KEY</span> on
        the engine to see them and record trades. It is stored in this browser only.
      </p>
      <input id="owner-key" className="field font-mono" type="password" autoComplete="off"
        placeholder="Paste the write key" value={value}
        onChange={(e) => setValue(e.target.value)} />
      <button type="submit" className="btn-ghost w-full" disabled={!value.trim()}>
        Save key to this browser
      </button>
    </form>
  );
}
