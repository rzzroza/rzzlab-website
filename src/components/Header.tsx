"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/signals", label: "Signals" },
  { href: "/markets", label: "Markets" },
  { href: "/history", label: "History" },
  { href: "/method", label: "Method" },
] as const;

export function Header() {
  const pathname = usePathname();
  const skipTarget = pathname?.startsWith("/markets")
    ? "#market-main"
    : "#main-content";

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname?.startsWith(`${href}/`);

  const desktopLinkClass = (href: string) =>
    cn(
      "inline-flex min-h-11 items-center border-b-2 px-0.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long",
      isActive(href)
        ? "border-signal-long text-ink-100"
        : "border-transparent text-ink-300 hover:text-ink-100"
    );

  const mobileLinkClass = (href: string) =>
    cn(
      "flex min-h-11 items-center rounded-md px-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-long",
      isActive(href)
        ? "bg-base-800 text-ink-100"
        : "text-ink-300 hover:bg-base-800 hover:text-ink-100"
    );

  return (
    <>
      <a
        href={skipTarget}
        className="sr-only rounded bg-base-800 p-3 text-sm text-ink-100 focus-visible:not-sr-only focus-visible:fixed focus-visible:left-3 focus-visible:top-3 focus-visible:z-[100] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long"
      >
        Lewati ke konten utama
      </a>
      <header className="sticky top-0 z-50 border-b border-base-700/60 bg-base-900/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="rzzLAB Home" className="flex items-baseline gap-1.5">
            <span className="font-mono text-lg font-semibold tracking-tight text-ink-100">
              rzz
            </span>
            <span className="font-mono text-lg font-semibold tracking-tight text-signal-long">
              LAB
            </span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-5">
            <nav aria-label="Navigasi utama" className="hidden items-center gap-4 sm:flex lg:gap-6">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={desktopLinkClass(item.href)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div
              className="flex items-center gap-2"
              title="Situs publik; harga menggunakan snapshot provider"
            >
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ink-400" />
              <span className="sr-only sm:hidden">PUBLIC</span>
              <span className="hidden font-mono text-xs text-ink-300 sm:inline">
                PUBLIC
              </span>
            </div>

            <details key={pathname} className="relative sm:hidden">
              <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-md border border-base-700 px-3 text-sm text-ink-100 marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal-long">
                Menu
              </summary>
              <nav
                aria-label="Navigasi utama seluler"
                className="absolute right-0 top-full z-[60] mt-2 grid min-w-48 gap-1 rounded-lg border border-base-700 bg-base-900 p-2 shadow-xl"
              >
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={mobileLinkClass(item.href)}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </details>
          </div>
        </div>
      </header>
    </>
  );
}
