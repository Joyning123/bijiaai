"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Activity, BookOpen, Coins, Cpu, Loader2 } from "lucide-react";

const TABS = [
  {
    href: "/",
    label: "订阅比价",
    icon: Activity,
    match: (p: string) => p === "/",
  },
  {
    href: "/relays",
    label: "API中转",
    icon: Cpu,
    match: (p: string) => p.startsWith("/relays"),
  },
  {
    href: "/paofu",
    label: "跑付收量",
    icon: Coins,
    match: (p: string) => p.startsWith("/paofu"),
  },
  {
    href: "/guides",
    label: "AI资讯",
    icon: BookOpen,
    match: (p: string) => p.startsWith("/guides"),
  },
];

export function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const [loadingHref, setLoadingHref] = useState<string | null>(null);

  useEffect(() => {
    setLoadingHref(null);
  }, [pathname]);

  // 私密后台页不展示前台底部导航栏
  if (pathname.startsWith("/console") || pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <nav
      aria-label="手机端主导航"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      className="md:hidden fixed bottom-0 left-0 right-0 z-[90] border-t border-slate-200 bg-white shadow-[0_-4px_16px_rgba(15,23,42,0.08)] pointer-events-auto"
    >
      <div className="grid grid-cols-4 h-14">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isCurrent = tab.match(pathname);
          const isLoading = loadingHref === tab.href;
          const highlighted = isLoading || (isCurrent && !loadingHref);

          return (
            <a
              key={tab.href}
              href={tab.href}
              onClick={(e) => {
                if (pathname === tab.href) {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  return;
                }
                setLoadingHref(tab.href);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold touch-manipulation select-none active:bg-blue-50 transition ${
                highlighted ? "text-blue-600 bg-blue-50/40" : "text-slate-600"
              }`}
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />
              ) : (
                <Icon
                  className={`h-5 w-5 ${
                    highlighted ? "text-blue-600 stroke-[2.4]" : "text-slate-400"
                  }`}
                />
              )}
              <span>{isLoading ? "跳转中..." : tab.label}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
