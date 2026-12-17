"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, X } from "lucide-react";
import { ContactWidget, type ContactInfoProps } from "./ContactWidget";

export interface SearchIndexItem {
  kind: "product" | "relay" | "article";
  title: string;
  subtitle: string;
  badge: string;
  href: string;
}

const NAV_LINKS = [
  { href: "/", label: "订阅行情", tag: "", match: (p: string) => p === "/" || p.startsWith("/products") },
  { href: "/shops", label: "收录专区", tag: "认证", match: (p: string) => p.startsWith("/shops") },
  { href: "/vcards", label: "虚拟卡自充", tag: "防封", match: (p: string) => p.startsWith("/vcards") },
  { href: "/relays", label: "API 中转", tag: "0.15x", match: (p: string) => p.startsWith("/relays") },
  { href: "/calculator", label: "省钱计算器", tag: "", match: (p: string) => p.startsWith("/calculator") },
  { href: "/paofu", label: "跑付收量", tag: "", match: (p: string) => p.startsWith("/paofu") },
  { href: "/guides", label: "AI 资讯", tag: "", match: (p: string) => p.startsWith("/guides") },
];

export function SiteHeaderClient({
  siteName,
  contactInfo,
  searchIndex,
}: {
  siteName: string;
  contactInfo: ContactInfoProps;
  searchIndex: SearchIndexItem[];
}) {
  const pathname = usePathname() || "/";
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const q = query.trim().toLowerCase();
  const matches = searchIndex
    .filter(
      (item) =>
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q)
    )
    .slice(0, 12);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex h-[54px] lg:h-[62px] max-w-[1280px] items-center justify-between gap-2 px-3 sm:px-5">
          {/* Brand Lockup */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5 group">
            <div className="flex h-8 w-8 lg:h-[34px] lg:w-[34px] items-center justify-center rounded-[10px] bg-gradient-to-br from-blue-700 to-sky-600 text-white shadow-sm">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
                <circle cx="12" cy="12" r="9" strokeOpacity="0.45" />
                <circle cx="12" cy="12" r="5" strokeOpacity="0.75" />
                <path d="M12 12 L18.5 5.5" />
                <circle cx="12" cy="12" r="2" fill="#fff" />
                <circle cx="17.5" cy="6.5" r="1.8" fill="#34d399" stroke="none" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[15px] lg:text-base font-extrabold tracking-tight text-slate-950">
                  {siteName || "查AI价"}
                </span>
                <span className="rounded bg-slate-950 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white">
                  PRO
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-500 leading-none mt-0.5">
                AI 算力与订阅行情终端 · chaaijia.com
              </p>
            </div>
          </Link>

          {/* Desktop Single-Line Navigation */}
          <nav className="hidden xl:flex items-center gap-1" aria-label="主导航">
            {NAV_LINKS.map((link) => {
              const active = link.match(pathname);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-[12.5px] font-semibold transition ${
                    active
                      ? "bg-slate-950 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                  }`}
                >
                  <span>{link.label}</span>
                  {link.tag && (
                    <span
                      className={`rounded-full px-1.5 py-0 text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-emerald-200"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {link.tag}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              title="快捷搜索 (Ctrl+K)"
              className="hidden lg:inline-flex w-[138px] shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 hover:border-slate-300 hover:text-slate-900 transition"
            >
              <span className="inline-flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5" />
                全站搜索...
              </span>
              <span className="rounded border border-slate-300 bg-white px-1 py-0.5 font-mono text-[10px] text-slate-600">
                Ctrl K
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="搜索"
              className="inline-flex lg:hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              href="/submit"
              className="hidden sm:inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              申请收录
            </Link>

            <ContactWidget info={contactInfo} variant="header" />
          </div>
        </div>

        {/* Tablet & Mobile Horizontal Channel Strip */}
        <div className="xl:hidden flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-1.5 no-scrollbar">
          {NAV_LINKS.map((link) => {
            const active = link.match(pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-slate-950 text-white"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span>{link.label}</span>
                {link.tag && (
                  <span
                    className={`rounded-full px-1.5 text-[10px] font-bold ${
                      active ? "bg-white/20 text-emerald-200" : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {link.tag}
                  </span>
                )}
              </Link>
            );
          })}
          <Link
            href="/submit"
            className="sm:hidden inline-flex shrink-0 items-center whitespace-nowrap rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600"
          >
            申请收录
          </Link>
        </div>
      </header>

      {/* Quick Search Modal (Ctrl+K) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/50 backdrop-blur-xs px-3 pt-16 sm:pt-24"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-[540px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜订阅商品、API 中转站、最新 AI 资讯..."
                className="flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2">
              {matches.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  未找到匹配结果，试试搜 Gemini、Claude、GPT 或 TTKey
                </div>
              ) : (
                matches.map((m, idx) => (
                  <Link
                    key={`${m.href}-${idx}`}
                    href={m.href}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-100 transition"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs sm:text-sm font-bold text-slate-900">
                        {m.title}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 mt-0.5">
                        {m.subtitle}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700 tnum">
                      {m.badge}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
