"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function Header() {
  const pathname = usePathname();

  const linkClass = (href: string) =>
    cn(
      "inline-flex min-h-11 items-center rounded-sm px-0.5 text-[11px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long sm:px-0 sm:text-sm",
      pathname === href || (href !== "/" && pathname?.startsWith(href))
        ? "text-ink-100"
        : "text-ink-300 hover:text-ink-100"
    );

  return (
    <header className="sticky top-0 z-50 border-b border-base-700/60 bg-base-900/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-baseline gap-1.5">
          <span className="font-mono text-lg font-semibold tracking-tight text-ink-100">
            rzz
          </span>
          <span className="font-mono text-lg font-semibold tracking-tight text-signal-long">
            LAB
          </span>
        </Link>

        <nav aria-label="Navigasi utama" className="flex items-center gap-2.5 sm:gap-6">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className={linkClass("/")}>
            Signals
          </Link>
          <Link href="/markets" aria-current={pathname?.startsWith("/markets") ? "page" : undefined} className={linkClass("/markets")}>
            Markets
          </Link>
          <Link href="/history" aria-current={pathname?.startsWith("/history") ? "page" : undefined} className={linkClass("/history")}>
            History
          </Link>
          <Link href="/method" aria-current={pathname?.startsWith("/method") ? "page" : undefined} className={linkClass("/method")}>
            Method
          </Link>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping motion-reduce:animate-none rounded-full bg-signal-long opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-signal-long" />
            </span>
            <span className="hidden font-mono text-xs text-ink-300 sm:inline">
              LIVE
            </span>
          </div>
        </nav>
      </div>
    </header>
  );
}
