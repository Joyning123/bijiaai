"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BookOpen, Coins, Cpu } from "lucide-react";

const TABS = [
  {
    href: "/",
    label: "订阅比价",
    icon: Activity,
    match: (p: string) => p === "/" || p.startsWith("/products"),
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

  // 后台管理页不展示前台底部导航栏
  if (pathname.startsWith("/admin")) return null;

  return (
    <nav
      aria-label="手机端主导航"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200/95 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
    >
      <div className="grid grid-cols-4 h-14">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.match(pathname);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition ${
                active ? "text-blue-600" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon
                className={`h-4.5 w-4.5 ${
                  active ? "text-blue-600 stroke-[2.4]" : "text-slate-400"
                }`}
              />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
