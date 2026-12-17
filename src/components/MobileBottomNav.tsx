"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BookOpen, Calculator, Cpu, CreditCard } from "lucide-react";

const ITEMS = [
  { href: "/", label: "行情", icon: Activity, match: (p: string) => p === "/" || p.startsWith("/products") },
  { href: "/vcards", label: "虚拟卡", icon: CreditCard, match: (p: string) => p.startsWith("/vcards") },
  { href: "/relays", label: "API中转", icon: Cpu, match: (p: string) => p.startsWith("/relays") },
  { href: "/calculator", label: "算省钱", icon: Calculator, match: (p: string) => p.startsWith("/calculator") },
  { href: "/guides", label: "AI资讯", icon: BookOpen, match: (p: string) => p.startsWith("/guides") },
];

export function MobileBottomNav() {
  const pathname = usePathname() || "/";
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 grid grid-cols-5 gap-0.5 border-t border-slate-200 bg-white/95 backdrop-blur-md px-1 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
      aria-label="手机端底部导航"
    >
      {ITEMS.map((item) => {
        const active = item.match(pathname);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10.5px] font-bold transition ${
              active ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Icon className="h-[18px] w-[18px]" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
