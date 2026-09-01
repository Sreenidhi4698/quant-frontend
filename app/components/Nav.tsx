"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, LayoutGrid, ListFilter, Radio, Sun } from "lucide-react";
import SearchCommand from "./SearchCommand";

const LINKS = [
  { href: "/", label: "Overview", icon: LayoutGrid },
  { href: "/today", label: "Today", icon: Sun },
  { href: "/screener", label: "Screener", icon: ListFilter },
  { href: "/portfolio", label: "Portfolio", icon: Briefcase },
];

export default function Nav() {
  const path = usePathname();
  const active = (href: string) =>
    href === "/" ? path === "/" : path.startsWith(href);

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[212px] flex-col
                        border-r border-ink-600 bg-ink-900/70 backdrop-blur-xl z-40">
        <div className="px-5 h-16 flex items-center border-b border-ink-600">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="w-7 h-7 rounded-lg bg-brass grid place-items-center shrink-0
                             transition-transform duration-300 group-hover:scale-105">
              <span className="font-mono text-[13px] font-bold text-ink">N</span>
            </span>
            <span className="font-bold tracking-tight text-[15px] text-chalk">Nexus</span>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}
              className={`relative flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium
                transition-colors duration-200
                ${active(href)
                  ? "text-chalk bg-ink-700"
                  : "text-chalk-faint hover:text-chalk-soft hover:bg-ink-800/70"}`}>
              {active(href) && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r bg-brass" />
              )}
              <Icon size={15} strokeWidth={2} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="px-5 py-4 border-t border-ink-600 space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-chalk-dim">
            <Radio size={10} className="text-up" />
            momentum-v1
          </div>
          <p className="text-[10px] text-chalk-dim leading-relaxed">
            Research tool. Not investment advice.
          </p>
        </div>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-30 h-16 border-b border-ink-600
                         bg-ink/80 backdrop-blur-xl lg:pl-[212px]">
        <div className="h-full px-4 sm:px-6 flex items-center gap-4">
          <Link href="/" className="lg:hidden flex items-center gap-2 shrink-0">
            <span className="w-7 h-7 rounded-lg bg-brass grid place-items-center">
              <span className="font-mono text-[13px] font-bold text-ink">N</span>
            </span>
          </Link>
          <SearchCommand />
        </div>
      </header>

      {/* Mobile tab bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-ink-600
                      bg-ink-900/95 backdrop-blur-xl">
        <div className="grid grid-cols-4">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}
              className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors
                ${active(href) ? "text-brass" : "text-chalk-dim"}`}>
              <Icon size={17} strokeWidth={2} />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
