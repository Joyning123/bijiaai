"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ApprovedShowcaseItem } from "@/lib/approved-directory";
import { ArrowRight, ExternalLink, Search, X } from "lucide-react";

export interface MarketRowItem {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  officialCny: number;
  lowestEscrow: number | null;
  warrantyMin?: number | null;
  medianCny: number | null;
  change24h: number;
  isAtl: boolean;
  grade: "AAA" | "AA" | "A";
  escrowShopCount: number;
  totalShopCount: number;
  escrowOfferCount: number;
  totalOfferCount: number;
  baitBlocked: number;
  history14d: number[];
  hotScore: number;
}

export interface DirectoryShopItem {
  id: string;
  name: string;
  baseUrl: string;
  group: "escrow_16688" | "escrow_liandong" | "standalone";
  isEscrow: boolean;
  label: string;
  offerCount: number;
}

function brandPalette(brand: string): { color: string; bg: string } {
  const b = brand.toLowerCase();
  if (b.includes("chatgpt") || b.includes("openai")) return { color: "#059669", bg: "#ecfdf5" };
  if (b.includes("gemini") || b.includes("google") || b.includes("anti")) return { color: "#1d4ed8", bg: "#eff6ff" };
  if (b.includes("claude")) return { color: "#c2410c", bg: "#fff7ed" };
  if (b.includes("codex")) return { color: "#3730a3", bg: "#eef2ff" };
  if (brand === "接码") return { color: "#dc2626", bg: "#fef2f2" };
  if (brand === "邮箱") return { color: "#0369a1", bg: "#f0f9ff" };
  if (b.includes("kiro")) return { color: "#7e22ce", bg: "#faf5ff" };
  if (brand === "礼品卡") return { color: "#b45309", bg: "#fffbeb" };
  if (b.includes("cursor") || b.includes("grok")) return { color: "#0f172a", bg: "#f1f5f9" };
  return { color: "#6d28d9", bg: "#f5f3ff" };
}

function fmtPrice(v: number): string {
  return v < 10 ? v.toFixed(2) : v.toFixed(1);
}

function Sparkline({ points, isDown }: { points: number[]; isDown: boolean }) {
  const w = 80;
  const h = 26;
  const pad = 3;
  const safe = points.length >= 2 ? points : [10, 10];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = Math.max(max - min, 0.5);
  const coords = safe.map((v, i) => {
    const x = pad + (i / Math.max(safe.length - 1, 1)) * (w - pad * 2);
    const y = h - pad - ((v - min) / span) * (h - pad * 2);
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });
  const stroke = isDown ? "#059669" : "#e11d48";
  const poly = coords.map((c) => c.join(",")).join(" ");
  const last = coords[coords.length - 1];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="block shrink-0">
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={poly}
      />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={stroke} />
    </svg>
  );
}

export function MarketTerminalClient({
  rows,
  shops,
  stats,
  ttkeyRelay,
  topPaofu,
  officialShowcase = [],
}: {
  rows: MarketRowItem[];
  shops: DirectoryShopItem[];
  officialShowcase?: ApprovedShowcaseItem[];
  stats: {
    sourceCount: number;
    inStockCount: number;
    baitCount: number;
    avgSavePct: number;
    atlCount: number;
  };
  ttkeyRelay: {
    id: string;
    name: string;
    gptEff: number;
    claudeEff: number;
    gptRatio: number;
    claudeRatio: number;
    latencyMs: number;
    uptimePct: number;
  } | null;
  topPaofu: {
    name: string;
    priceSummary: string;
    unitPriceCny: number;
    count: number;
  };
}) {
  const [activeBrand, setActiveBrand] = useState("ALL");
  const [escrowOnly, setEscrowOnly] = useState(true);
  const [sortBy, setSortBy] = useState<"hot" | "discount" | "price" | "drop">("hot");

  // Full 238-shop directory slide-over drawer
  const [dirOpen, setDirOpen] = useState(false);
  const [dirFilter, setDirFilter] = useState<"ALL" | "escrow_16688" | "escrow_liandong" | "standalone">("ALL");
  const [dirSearch, setDirSearch] = useState("");
  const [dirLimit, setDirLimit] = useState(40);

  useEffect(() => {
    if (!dirOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDirOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirOpen]);

  const brands = useMemo(() => {
    return ["ALL", ...Array.from(new Set(rows.map((r) => r.brand)))];
  }, [rows]);

  const sortedRows = useMemo(() => {
    const filtered = rows.filter((r) => activeBrand === "ALL" || r.brand === activeBrand);
    return [...filtered].sort((a, b) => {
      if (sortBy === "price") {
        return (a.lowestEscrow ?? 99999) - (b.lowestEscrow ?? 99999);
      }
      if (sortBy === "discount") {
        const da = a.lowestEscrow ? 1 - a.lowestEscrow / Math.max(a.officialCny, 1) : -1;
        const db = b.lowestEscrow ? 1 - b.lowestEscrow / Math.max(b.officialCny, 1) : -1;
        return db - da;
      }
      if (sortBy === "drop") return a.change24h - b.change24h;
      return b.hotScore - a.hotScore;
    });
  }, [rows, activeBrand, sortBy]);

  const shopCounts = useMemo(() => {
    let c16688 = 0;
    let cLd = 0;
    let cInd = 0;
    for (const s of shops) {
      if (s.group === "escrow_16688") c16688++;
      else if (s.group === "escrow_liandong") cLd++;
      else cInd++;
    }
    return { c16688, cLd, cInd };
  }, [shops]);

  const filteredShops = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return shops.filter((s) => {
      if (dirFilter !== "ALL" && s.group !== dirFilter) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.baseUrl.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [shops, dirFilter, dirSearch]);

  const gradeBadgeCls = (g: "AAA" | "AA" | "A") =>
    g === "AAA"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : g === "AA"
      ? "border-blue-200 bg-blue-50 text-blue-700"
      : "border-amber-200 bg-amber-50 text-amber-700";

  return (
    <div className="mx-auto max-w-[1280px] px-3 sm:px-5 py-3.5 sm:py-5 space-y-3.5 sm:space-y-5">
      {/* 1. Financial KPI Intelligence Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5" aria-label="行情概览">
        <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4 shadow-2xs flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-slate-500">
            <span className="truncate">查AI价景气指数</span>
            <span className="shrink-0 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-emerald-700">
              实时监测
            </span>
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 tnum">86.4</span>
            <span className="text-[11px] text-slate-500">
              均省 <strong className="text-emerald-600 tnum">{stats.avgSavePct}%</strong>
            </span>
          </div>
          <div className="text-[10.5px] sm:text-[11.5px] text-slate-500 leading-snug">
            覆盖 {rows.length} 个主流 SKU · {stats.atlCount} 项近期低位
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDirOpen(true)}
          className="text-left rounded-xl border border-slate-200 bg-white p-3 sm:p-4 shadow-2xs hover:border-blue-400 transition flex flex-col justify-between gap-1.5"
        >
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-slate-500">
            <span className="truncate">收录爬取店铺</span>
            <span className="shrink-0 whitespace-nowrap rounded-full border border-blue-200 bg-blue-50 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-blue-700">
              看全库 →
            </span>
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 tnum whitespace-nowrap">
              {stats.sourceCount}{" "}
              <span className="text-[11px] sm:text-sm font-semibold text-slate-500">家店</span>
            </span>
            <span className="text-[11px] text-slate-500 tnum">
              <strong>{stats.inStockCount.toLocaleString()}</strong> 现货
            </span>
          </div>
          <div className="text-[10.5px] sm:text-[11.5px] text-slate-500 leading-snug">
            自动拦截 <strong className="text-amber-700 tnum">{stats.baitCount.toLocaleString()}</strong> 条 ¥1 钓鱼单
          </div>
        </button>

        <Link
          href="/relays"
          className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4 shadow-2xs hover:border-blue-400 transition flex flex-col justify-between gap-1.5"
        >
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-slate-500">
            <span className="truncate">API 中转最低实付</span>
            <span className="shrink-0 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-emerald-700">
              在线 {ttkeyRelay ? `${ttkeyRelay.uptimePct}%` : "99.9%"}
            </span>
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-blue-700 tnum whitespace-nowrap">
              ¥{ttkeyRelay ? ttkeyRelay.gptEff.toFixed(2) : "0.15"}{" "}
              <span className="text-[11px] sm:text-xs font-semibold text-slate-500">/官$1</span>
            </span>
            <span className="text-[11px] text-slate-500">TTKey #1</span>
          </div>
          <div className="text-[10.5px] sm:text-[11.5px] text-slate-500 leading-snug">
            GPT {ttkeyRelay?.gptRatio ?? 0.15}x · Claude 高缓存 {ttkeyRelay?.claudeRatio ?? 0.3}x
          </div>
        </Link>

        <Link
          href="/paofu"
          className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4 shadow-2xs hover:border-amber-400 transition flex flex-col justify-between gap-1.5"
        >
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold text-slate-500">
            <span className="truncate">跑付收量参考</span>
            <span className="shrink-0 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-amber-700">
              24H 结算
            </span>
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950 tnum whitespace-nowrap">
              ¥{topPaofu.unitPriceCny}{" "}
              <span className="text-[11px] sm:text-xs font-semibold text-slate-500">起</span>
            </span>
            <span className="text-[11px] text-slate-500">{topPaofu.count} 家收量中</span>
          </div>
          <div className="text-[10.5px] sm:text-[11.5px] text-slate-500 leading-snug truncate">
            {topPaofu.name}
          </div>
        </Link>
      </section>

      {/* 2. Dark Navy Spotlight Banner (TTKey + ZovoCard Dual Quick Entry) */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-[#0b1220] via-[#162447] to-[#1d356b] px-4 py-3 text-white shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
          <span className="w-fit shrink-0 rounded-md border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
            站长自营 · 实测 #1
          </span>
          <div className="text-xs sm:text-[13px] text-slate-200 leading-snug">
            <strong className="text-white">高频写代码 / Claude Code / Codex：</strong>
            直连 <strong className="text-white">TTKey 企业中转（ttkey.si）</strong>，GPT{" "}
            <strong className="text-white">{ttkeyRelay?.gptRatio ?? 0.15}x</strong> · Claude{" "}
            <strong className="text-white">{ttkeyRelay?.claudeRatio ?? 0.3}x</strong> · 1元=1刀，月均再省 60%+
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/calculator"
            className="flex-1 sm:flex-none text-center whitespace-nowrap rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 transition"
          >
            算算能省多少
          </Link>
          <a
            href={ttkeyRelay ? `/go/relay/${ttkeyRelay.id}?from=home_spotlight` : "https://ttkey.si"}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 sm:flex-none text-center whitespace-nowrap rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 transition"
          >
            直达测速 →
          </a>
        </div>
      </section>

      {/* 3. Main Commercial Market Table (Desktop) & Native Cards (Mobile) */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 px-4 sm:px-5 py-3.5 sm:py-4">
          <div>
            <h1 className="text-base sm:text-[17px] font-extrabold tracking-tight text-slate-950">
              AI 订阅实时比价行情榜
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              实时聚合 {stats.sourceCount} 家担保卡网现货底价，自动剔除 ¥1 引流钓鱼单 · 点击任意行进入全渠道比价
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDirOpen(true)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              查看全部 <strong className="tnum text-slate-950">{stats.sourceCount}</strong> 家爬取店铺 →
            </button>
          </div>
        </div>

        {/* Filter & Sort Toolbar */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 border-b border-slate-200 bg-slate-50 px-3.5 sm:px-5 py-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0 no-scrollbar">
            {brands.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setActiveBrand(b)}
                className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  activeBrand === b
                    ? "border-slate-950 bg-slate-950 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950"
                }`}
              >
                {b === "ALL" ? `全部 SKU (${rows.length})` : b}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2.5">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600 select-none">
              <input
                type="checkbox"
                checked={escrowOnly}
                onChange={(e) => setEscrowOnly(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>仅看大平台担保店</span>
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "hot" | "discount" | "price" | "drop")}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none"
            >
              <option value="hot">按市场热度排序</option>
              <option value="discount">按省钱折扣从高到低</option>
              <option value="price">按担保底价从低到高</option>
              <option value="drop">按 24H 降幅最大</option>
            </select>
          </div>
        </div>

        {/* Desktop Financial Table (Strictly hidden below md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-white text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <th className="px-3.5 py-2.5">订阅服务 / 规格</th>
                <th className="px-3 py-2.5 text-right">担保底价</th>
                <th className="px-3 py-2.5 text-right">官方 / 省</th>
                <th className="px-3 py-2.5 text-right">24H</th>
                <th className="px-3 py-2.5">14日走势</th>
                <th className="px-3 py-2.5">评级 / 担保店</th>
                <th className="px-3.5 py-2.5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedRows.map((p) => {
                const pal = brandPalette(p.brand);
                const low = p.lowestEscrow;
                const savePct =
                  low !== null ? Math.max(0, Math.round((1 - low / Math.max(p.officialCny, 1)) * 100)) : 0;
                const shopCount = escrowOnly ? p.escrowShopCount : p.totalShopCount;
                const offerCount = escrowOnly ? p.escrowOfferCount : p.totalOfferCount;
                const chgTxt = `${p.change24h > 0 ? "+" : ""}${p.change24h.toFixed(1)}%`;

                return (
                  <tr key={p.id} className="hover:bg-slate-50/90 transition">
                    <td className="px-3.5 py-3">
                      <Link href={`/products/${p.slug}`} className="flex items-center gap-2.5 group">
                        <div
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-900/10 text-xs font-extrabold"
                          style={{ background: pal.bg, color: pal.color }}
                        >
                          {/[\u4e00-\u9fa5]/.test(p.brand) ? p.brand.slice(0, 2) : p.brand.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[13.5px] text-slate-950 group-hover:text-blue-700 transition">
                              {p.name}
                            </span>
                            {p.isAtl && low !== null && (
                              <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0 text-[10px] font-bold text-emerald-700">
                                近期低位
                              </span>
                            )}
                          </div>
                          <div className="text-[11.5px] text-slate-500">
                            {p.brand} · {p.category} · {offerCount} 条现货 / 拦 {p.baitBlocked} 钓鱼单
                          </div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className={`text-[15.5px] font-extrabold tnum ${p.isAtl ? "text-emerald-600" : "text-slate-950"}`}>
                        {low !== null ? `¥${fmtPrice(low)}` : "暂无现货"}
                      </div>
                      <div className="text-[11px] text-slate-500 tnum">
                        {p.warrantyMin
                          ? `质保 ¥${fmtPrice(p.warrantyMin)}`
                          : p.medianCny
                            ? `均价 ¥${p.medianCny < 10 ? p.medianCny.toFixed(2) : Math.round(p.medianCny)}`
                            : "—"}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="text-xs font-bold text-slate-600 tnum">¥{Math.round(p.officialCny)}</div>
                      {low !== null && (
                        <div className="text-[11px] font-bold text-emerald-600 tnum">省 {savePct}%</div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold tnum ${
                          p.change24h <= 0
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-rose-200 bg-rose-50 text-rose-700"
                        }`}
                      >
                        {chgTxt}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <Sparkline points={p.history14d} isDown={p.change24h <= 0} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex min-w-[34px] items-center justify-center rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-extrabold ${gradeBadgeCls(
                            p.grade
                          )}`}
                        >
                          {p.grade}
                        </span>
                        <div>
                          <div className="text-xs font-bold text-slate-900 tnum">{shopCount} 家</div>
                          <div className="text-[10.5px] text-slate-500">{escrowOnly ? "担保店" : "全渠道"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3.5 py-3 text-right">
                      <Link
                        href={`/products/${p.slug}`}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition"
                      >
                        全{shopCount}店 <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Native Mobile Card List (Strictly hidden at md and above) */}
        <div className="md:hidden flex flex-col gap-2.5 bg-slate-50 p-3">
          {sortedRows.map((p) => {
            const pal = brandPalette(p.brand);
            const low = p.lowestEscrow;
            const savePct =
              low !== null ? Math.max(0, Math.round((1 - low / Math.max(p.officialCny, 1)) * 100)) : 0;
            const shopCount = escrowOnly ? p.escrowShopCount : p.totalShopCount;
            const offerCount = escrowOnly ? p.escrowOfferCount : p.totalOfferCount;
            const chgTxt = `${p.change24h > 0 ? "+" : ""}${p.change24h.toFixed(1)}%`;

            return (
              <Link
                key={p.id}
                href={`/products/${p.slug}`}
                className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs active:border-blue-500 transition"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-900/10 text-xs font-extrabold"
                      style={{ background: pal.bg, color: pal.color }}
                    >
                      {/[\u4e00-\u9fa5]/.test(p.brand) ? p.brand.slice(0, 2) : p.brand.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-extrabold text-slate-950 leading-snug">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {offerCount} 条现货 · 拦 {p.baitBlocked} 钓鱼单
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] font-extrabold ${gradeBadgeCls(
                      p.grade
                    )}`}
                  >
                    {p.grade}
                  </span>
                </div>

                <div className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className="text-xl font-extrabold text-emerald-600 tnum">
                        {low !== null ? `¥${fmtPrice(low)}` : "暂无现货"}
                      </span>
                      <span className="text-xs text-slate-400 line-through tnum">
                        ¥{Math.round(p.officialCny)}
                      </span>
                      {low !== null && (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0 text-[10px] font-bold text-emerald-700 tnum">
                          省 {savePct}%
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 tnum">
                      {p.warrantyMin ? `质保 ¥${fmtPrice(p.warrantyMin)} · ` : p.medianCny ? `均价 ¥${p.medianCny < 10 ? p.medianCny.toFixed(2) : Math.round(p.medianCny)} · ` : ""}
                      {shopCount} 家{escrowOnly ? "担保店" : "渠道"}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Sparkline points={p.history14d} isDown={p.change24h <= 0} />
                    <span
                      className={`rounded-full border px-1.5 py-0 text-[10px] font-bold tnum ${
                        p.change24h <= 0
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                      }`}
                    >
                      24H {chgTxt}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-500">点击查看全渠道比价与 ZovoCard 自充</span>
                  <span className="inline-flex items-center gap-1 text-blue-700">
                    全{shopCount}店 <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3.5. Dedicated Official Submitted & Approved Exhibition Zone (Distinguished from 241 auto-crawled shops) */}
      {officialShowcase.length > 0 && (
        <section className="rounded-2xl border-2 border-amber-200/80 bg-gradient-to-br from-amber-50/50 via-white to-slate-50/40 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-[17px] font-extrabold text-slate-950">
                  🏅 官方认证收录专区（商家主动入驻展位）
                </h2>
                <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10.5px] font-extrabold text-white tnum">
                  已核验 {officialShowcase.length} 个展位
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                经商户主动申请并由站长人工核验的认证渠道，与全网爬虫自动巡检的普通店铺明确区隔
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/submit"
                className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 transition"
              >
                + 免费申请入驻展位
              </Link>
              <Link
                href="/shops"
                className="inline-flex items-center gap-1 rounded-xl bg-slate-950 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition"
              >
                查看全部收录专区 <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {officialShowcase.slice(0, 6).map((item) => {
              const targetHref =
                item.subType === "relay" && item.matchedRelayId
                  ? `/go/relay/${item.matchedRelayId}?from=home_featured`
                  : `/go/shop/${item.id}?from=home_featured`;
              return (
                <a
                  key={item.id}
                  href={targetHref}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="group flex flex-col justify-between gap-2.5 rounded-xl border border-amber-200/80 bg-white p-3.5 hover:border-amber-400 hover:shadow-xs transition min-w-0"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0 text-[10px] font-extrabold text-white">
                        🏅 官方收录
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0 text-[10px] font-bold text-slate-600">
                          {item.platformBadge}
                        </span>
                        {item.matchedOfferCount !== null && item.matchedOfferCount > 0 && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0 text-[10px] font-bold text-emerald-700 tnum">
                            {item.matchedOfferCount}条现货
                          </span>
                        )}
                        {item.matchedRelayLatencyMs !== null && item.matchedRelayLatencyMs > 0 && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0 text-[10px] font-bold text-emerald-700 tnum">
                            {item.matchedRelayLatencyMs}ms
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-[13.5px] font-extrabold text-slate-950 group-hover:text-blue-700 transition truncate">
                      {item.shopName}
                    </div>
                    <p className="text-[11.5px] text-slate-500 line-clamp-2 leading-relaxed break-words">
                      {item.note}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] font-bold">
                    <span className="truncate text-slate-400 font-mono">
                      {item.shopUrl.replace(/^https?:\/\//, "").slice(0, 32)}
                    </span>
                    <span className="shrink-0 inline-flex items-center gap-0.5 text-blue-700">
                      直达 <ExternalLink className="h-3 w-3" />
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Quick Cross-Link Strip for ZovoCard Self-Sub & AI Guides */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Link
          href="/vcards"
          className="flex items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50/70 to-white p-4 hover:border-blue-400 transition"
        >
          <div className="min-w-0">
            <span className="rounded-full border border-blue-200 bg-white px-2 py-0.5 text-[10.5px] font-bold text-blue-700">
              官号防封 · 保留聊天记录
            </span>
            <div className="mt-1.5 text-sm font-extrabold text-slate-950">
              ZovoCard 虚拟卡自充实测专区（邀请码 FM2RZZUF）
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              不想买成品号换号？直接给自己官号绑卡订阅 ChatGPT / Claude / Cursor
            </p>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 text-blue-700" />
        </Link>

        <Link
          href="/guides"
          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-slate-400 transition"
        >
          <div className="min-w-0">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">
              AI 资讯与每日行情日报
            </span>
            <div className="mt-1.5 text-sm font-extrabold text-slate-950">
              实时聚合 AI 前沿快讯、避坑指南与底价盘点
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              每篇文章自动联动站内对应订阅最低价，买前先看避坑评测
            </p>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 text-slate-600" />
        </Link>
      </section>

      {/* 5. Slide-Over Full 238-Shop Directory Drawer */}
      {dirOpen && (
        <div
          className="fixed inset-0 z-[90] flex justify-end bg-slate-950/50 backdrop-blur-xs"
          onClick={() => setDirOpen(false)}
        >
          <div
            className="flex h-screen w-full max-w-[640px] flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 sm:px-5 py-4">
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10.5px] font-bold text-blue-700">
                    实时爬取渠道库
                  </span>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700 tnum">
                    共 {shops.length} 家启用店铺
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-950">
                  全网已收录真实店铺库（{shops.length} 家）
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  16688 担保 {shopCounts.c16688} 家 · 链动系 {shopCounts.cLd} 家 · 独立站 {shopCounts.cInd} 家
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDirOpen(false)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { k: "ALL", label: `全部 (${shops.length})` },
                  { k: "escrow_16688", label: `16688 担保 (${shopCounts.c16688})` },
                  { k: "escrow_liandong", label: `链动系 (${shopCounts.cLd})` },
                  { k: "standalone", label: `独立站 (${shopCounts.cInd})` },
                ].map((c) => (
                  <button
                    key={c.k}
                    type="button"
                    onClick={() => {
                      setDirFilter(c.k as typeof dirFilter);
                      setDirLimit(40);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      dirFilter === c.k
                        ? "border-slate-950 bg-slate-950 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={dirSearch}
                  onChange={(e) => {
                    setDirSearch(e.target.value);
                    setDirLimit(40);
                  }}
                  placeholder="搜索店铺名或网址..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs sm:text-sm outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div className="space-y-2">
                {filteredShops.slice(0, dirLimit).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="text-xs sm:text-[13px] text-slate-900">{s.name}</strong>
                        <span
                          className={`rounded-full border px-2 py-0 text-[10px] font-bold ${
                            s.isEscrow
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {s.label}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0 text-[10px] font-semibold text-slate-600 tnum">
                          {s.offerCount} 条AI报价
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-slate-400">{s.baseUrl}</div>
                    </div>
                    <a
                      href={s.baseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      访问 <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>

              {filteredShops.length > dirLimit && (
                <button
                  type="button"
                  onClick={() => setDirLimit((n) => n + 60)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  展开更多店铺（已显示 {dirLimit} / {filteredShops.length} 家）
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
