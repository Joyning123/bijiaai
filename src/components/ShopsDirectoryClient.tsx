"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  PlusCircle,
  Search,
  ShieldCheck,
  Store,
  Wallet,
  XCircle,
} from "lucide-react";
import type { ApprovedShowcaseItem } from "@/lib/approved-directory";

export interface PublicDirectoryShop {
  id: string;
  name: string;
  baseUrl: string;
  group: "escrow_16688" | "escrow_liandong" | "standalone";
  isEscrow: boolean;
  isOfficialListed: boolean;
  label: string;
  offerCount: number;
  lastStatus: string;
  firstSeenDays: number;
}

export interface PublicDirectoryRelay {
  id: string;
  name: string;
  baseUrl: string;
  gptEff: number;
  claudeEff: number;
  uptimePct: number;
  latencyMs: number | null;
  isFeatured: boolean;
  isOfficialListed: boolean;
}

export interface PublicDirectoryPaofu {
  id: string;
  name: string;
  models: string;
  unitPriceCny: number;
  settlementCycle: string;
  status: string;
}

export interface PublicSubmissionRecord {
  id: string;
  subType: string;
  shopName: string;
  shopDomain: string;
  templateType: string;
  contactMasked: string;
  status: string;
  createdDate: string;
}

export function ShopsDirectoryClient({
  officialShowcase,
  shops,
  relays,
  paofuBoards,
  submissions,
}: {
  officialShowcase: ApprovedShowcaseItem[];
  shops: PublicDirectoryShop[];
  relays: PublicDirectoryRelay[];
  paofuBoards: PublicDirectoryPaofu[];
  submissions: PublicSubmissionRecord[];
}) {
  // 默认首屏即「官方认证收录展位」，与爬虫自动抓的普通店彻底区隔！
  const [tab, setTab] = useState<"featured" | "shops" | "relays" | "submissions">("featured");
  const [featuredType, setFeaturedType] = useState<"all" | "shop" | "relay" | "paofu">("all");
  const [platformFilter, setPlatformFilter] = useState<"all" | "official" | "escrow_16688" | "escrow_liandong">("all");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(48);

  const count16688 = useMemo(() => shops.filter((s) => s.group === "escrow_16688").length, [shops]);
  const countLiandong = useMemo(() => shops.filter((s) => s.group === "escrow_liandong").length, [shops]);
  const officialShopCount = useMemo(() => shops.filter((s) => s.isOfficialListed).length, [shops]);

  const filteredShowcase = useMemo(() => {
    const q = query.trim().toLowerCase();
    return officialShowcase.filter((item) => {
      if (featuredType !== "all" && item.subType !== featuredType) return false;
      if (!q) return true;
      return (
        item.shopName.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        item.shopUrl.toLowerCase().includes(q)
      );
    });
  }, [officialShowcase, featuredType, query]);

  const filteredShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shops.filter((s) => {
      if (platformFilter === "official" && !s.isOfficialListed) return false;
      if (platformFilter === "escrow_16688" && s.group !== "escrow_16688") return false;
      if (platformFilter === "escrow_liandong" && s.group !== "escrow_liandong") return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.baseUrl.toLowerCase().includes(q);
    });
  }, [shops, platformFilter, query]);

  const shownShops = filteredShops.slice(0, visibleCount);

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-5 py-6 sm:py-8 space-y-6 overflow-x-clip">
      {/* Hero Showcase Header */}
      <section className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/60 via-white to-blue-50/40 p-5 sm:p-8 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 font-extrabold text-amber-800">
              <Award className="h-3.5 w-3.5 text-amber-600" />
              官方认证收录专区 · 商家自主申请 + 站长人工核验入驻
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">
              与爬虫自动巡检库独立分区展示
            </span>
          </div>
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-blue-700 transition"
          >
            <PlusCircle className="h-3.5 w-3.5" /> 免费申请入驻收录专区 →
          </Link>
        </div>

        <div className="space-y-2 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
            查AI价 官方认证收录专区 &amp; 全网渠道总目录
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            凡通过「申请收录」并经站长核验入驻的优质店铺、API 中转站与跑付号台，均在本专区获得<strong>独立认证展位、首页露出与全站「🏅 官方收录」徽章</strong>；并与爬虫自动巡检的 <strong>{shops.length} 家</strong> 全网普通店铺清晰区分。
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => setTab("featured")}
            className="text-left rounded-2xl border-2 border-amber-300 bg-white p-4 shadow-2xs hover:border-amber-400 transition"
          >
            <span className="text-xs font-bold text-amber-700 flex items-center gap-1">
              <Award className="h-3.5 w-3.5" /> 官方认证收录展位
            </span>
            <span className="block mt-1 text-2xl font-extrabold text-slate-950 tnum">{officialShowcase.length} 个</span>
            <span className="block mt-0.5 text-[11px] text-slate-500">商户主动申请 · 首页与专区双重露出</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("shops")}
            className="text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-slate-300 transition"
          >
            <span className="block text-xs font-semibold text-slate-500">爬虫自动巡检担保店</span>
            <span className="block mt-1 text-2xl font-extrabold text-slate-950 tnum">{shops.length} 家</span>
            <span className="block mt-0.5 text-[11px] text-slate-500">
              16688 ({count16688}) · 链动系 ({countLiandong})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("relays")}
            className="text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-slate-300 transition"
          >
            <span className="block text-xs font-semibold text-slate-500">在线探活 API 中转 &amp; 跑付</span>
            <span className="block mt-1 text-2xl font-extrabold text-blue-700 tnum">{relays.length + paofuBoards.length} 家</span>
            <span className="block mt-0.5 text-[11px] text-slate-500">
              中转 {relays.length} 家 · 跑付号台 {paofuBoards.length} 家
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("submissions")}
            className="text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-slate-300 transition"
          >
            <span className="block text-xs font-semibold text-slate-500">全部投稿审核公示</span>
            <span className="block mt-1 text-2xl font-extrabold text-emerald-600 tnum">{submissions.length} 条</span>
            <span className="block mt-0.5 text-[11px] text-slate-500">公开透明 · 核验通过即上线展位</span>
          </button>
        </div>
      </section>

      {/* Main Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <button
          type="button"
          onClick={() => setTab("featured")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 transition ${
            tab === "featured"
              ? "bg-amber-600 text-white shadow-xs"
              : "border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          🏅 官方认证收录展位 ({officialShowcase.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("shops")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 transition ${
            tab === "shops"
              ? "bg-slate-950 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Store className="h-3.5 w-3.5" />
          爬虫自动巡检库 ({shops.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("relays")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 transition ${
            tab === "relays"
              ? "bg-slate-950 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Cpu className="h-3.5 w-3.5" />
          API 中转与跑付全库 ({relays.length + paofuBoards.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("submissions")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 transition ${
            tab === "submissions"
              ? "bg-blue-700 text-white shadow-xs"
              : "border border-blue-200 bg-blue-50/70 text-blue-800 hover:bg-blue-100"
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          投稿审核记录 ({submissions.length})
        </button>
      </div>

      {/* TAB 1 (DEFAULT): Official Submitted & Approved Exhibition Showcase */}
      {tab === "featured" && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              {[
                { k: "all", label: `全部认证展位 (${officialShowcase.length})` },
                { k: "shop", label: `发卡 / 会员店 (${officialShowcase.filter((i) => i.subType === "shop").length})` },
                { k: "relay", label: `API 中转站 (${officialShowcase.filter((i) => i.subType === "relay").length})` },
              ].map((item) => (
                <button
                  key={item.k}
                  type="button"
                  onClick={() => setFeaturedType(item.k as typeof featuredType)}
                  className={`rounded-lg border px-2.5 py-1 transition ${
                    featuredType === item.k
                      ? "border-amber-600 bg-amber-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索已收录商家名或介绍..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-amber-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredShowcase.map((item) => {
              const targetHref =
                item.subType === "relay" && item.matchedRelayId
                  ? `/go/relay/${item.matchedRelayId}?from=shops_featured`
                  : `/go/shop/${item.id}?from=shops_featured`;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3.5 rounded-2xl border-2 border-amber-200/80 bg-white p-5 shadow-2xs hover:border-amber-400 hover:shadow-sm transition min-w-0"
                >
                  <div className="space-y-2.5 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10.5px] font-extrabold text-white">
                        <Award className="h-3 w-3" /> 官方认证收录
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${
                            item.subType === "relay"
                              ? "border-blue-200 bg-blue-50 text-blue-700"
                              : item.isEscrow
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-slate-200 bg-slate-50 text-slate-700"
                          }`}
                        >
                          {item.platformBadge}
                        </span>
                        {item.matchedOfferCount !== null && item.matchedOfferCount > 0 && (
                          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700 tnum">
                            实采 {item.matchedOfferCount} 条现货
                          </span>
                        )}
                        {item.matchedRelayLatencyMs !== null && item.matchedRelayLatencyMs > 0 && (
                          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700 tnum">
                            在线 {item.matchedRelayLatencyMs}ms
                          </span>
                        )}
                      </div>
                    </div>

                    <h2 className="text-base font-extrabold text-slate-950 leading-snug break-words">
                      {item.shopName}
                    </h2>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 break-words [overflow-wrap:anywhere]">
                      {item.note}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="truncate font-mono">{item.shopUrl.replace(/^https?:\/\//, "")}</span>
                      <span className="shrink-0 tnum">收录 {item.createdDate}</span>
                    </div>
                    {item.contact && (
                      <div className="text-[11px] text-blue-700 font-medium truncate">
                        客服对接：{item.contact}
                      </div>
                    )}
                    <a
                      href={targetHref}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition"
                    >
                      {item.subType === "relay" ? "直达 API 中转官网" : "直达官方收录店铺"}{" "}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}

            {/* Merchant CTA Card inside Showcase */}
            <Link
              href="/submit"
              className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/40 p-6 text-center hover:border-blue-500 hover:bg-blue-50 transition min-h-[220px]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xs">
                <PlusCircle className="h-6 w-6" />
              </div>
              <div className="text-sm font-extrabold text-slate-950">申请入驻「官方收录专区」</div>
              <p className="text-xs text-slate-600 max-w-[230px] leading-relaxed">
                免费提交你的 16688 / 链动发卡店、API 中转站或跑付台，通过核验即享首页展位 + 全站「🏅 官方收录」认证标！
              </p>
              <span className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white">
                立即免费提交 →
              </span>
            </Link>
          </div>
        </section>
      )}

      {/* TAB 2: 241 Auto-Crawled Escrow Shops (with Official Listed pinned & badged) */}
      {tab === "shops" && (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              {[
                { k: "all", label: `全部巡检店 (${shops.length})` },
                { k: "official", label: `🏅 仅看官方认证收录 (${officialShopCount})` },
                { k: "escrow_16688", label: `16688 平台担保 (${count16688})` },
                { k: "escrow_liandong", label: `链动 / 寄售担保 (${countLiandong})` },
              ].map((item) => (
                <button
                  key={item.k}
                  type="button"
                  onClick={() => {
                    setPlatformFilter(item.k as typeof platformFilter);
                    setVisibleCount(48);
                  }}
                  className={`rounded-lg border px-2.5 py-1 transition ${
                    platformFilter === item.k
                      ? "border-slate-950 bg-slate-950 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleCount(48);
                }}
                placeholder="搜索店铺名或网址..."
                className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-white text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">店铺名称 &amp; 收录来源</th>
                  <th className="px-4 py-3">担保平台</th>
                  <th className="px-4 py-3 text-right">在售 AI 报价</th>
                  <th className="px-4 py-3">收录资历</th>
                  <th className="px-4 py-3 text-right">核验入口</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shownShops.map((s) => (
                  <tr
                    key={s.id}
                    className={`transition ${
                      s.isOfficialListed ? "bg-amber-50/40 hover:bg-amber-50/80" : "hover:bg-slate-50/80"
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{s.name}</span>
                        {s.isOfficialListed ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                            🏅 官方收录
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                            爬虫巡检
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate max-w-sm">{s.baseUrl}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                          s.group === "escrow_16688"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-blue-200 bg-blue-50 text-blue-700"
                        }`}
                      >
                        {s.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-slate-900 tnum">
                      {s.offerCount} 条
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 tnum">收录 {s.firstSeenDays} 天</td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={s.baseUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-500 hover:text-blue-700 transition"
                      >
                        进店 <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-100">
            {shownShops.map((s) => (
              <div
                key={s.id}
                className={`p-3.5 flex items-center justify-between gap-2.5 ${
                  s.isOfficialListed ? "bg-amber-50/40" : ""
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <strong className="text-[13px] text-slate-900 break-words">{s.name}</strong>
                    {s.isOfficialListed && (
                      <span className="rounded-full bg-amber-500 px-2 py-0 text-[10px] font-extrabold text-white">
                        🏅 官方收录
                      </span>
                    )}
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0 text-[10px] font-bold text-emerald-700">
                      {s.label}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 tnum">
                    {s.offerCount} 条报价 · 收录 {s.firstSeenDays} 天
                  </div>
                </div>
                <a
                  href={s.baseUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800"
                >
                  进店 <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>

          {filteredShops.length > shownShops.length && (
            <div className="flex flex-wrap items-center justify-center gap-2 border-t border-slate-100 p-4">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + 60)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:border-blue-400 hover:text-blue-700"
              >
                展开更多店铺（已显示 {shownShops.length} / {filteredShops.length} 家）
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredShops.length)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                全部展开
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Relays + Paofu */}
      {tab === "relays" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-950 flex items-center gap-1.5">
                <Cpu className="h-4 w-4 text-blue-600" /> 已收录 API 中转站 ({relays.length})
              </h2>
              <Link href="/relays" className="text-xs font-bold text-blue-700 hover:underline">
                进入探活测速榜 →
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {relays.map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <strong className="text-sm text-slate-900 truncate">{r.name}</strong>
                      {r.isFeatured && (
                        <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          严选 #1
                        </span>
                      )}
                      {r.isOfficialListed && (
                        <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                          🏅 官方收录
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 tnum">
                      GPT ¥{r.gptEff.toFixed(2)}/刀 · Claude ¥{r.claudeEff.toFixed(2)}/刀 · 在线 {r.uptimePct.toFixed(1)}%
                      {r.latencyMs ? ` · ${r.latencyMs}ms` : ""}
                    </div>
                  </div>
                  <a
                    href={`/go/relay/${r.id}?from=directory`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    直达 →
                  </a>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-950 flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-amber-600" /> 已收录跑付收量号台 ({paofuBoards.length})
              </h2>
              <Link href="/paofu" className="text-xs font-bold text-blue-700 hover:underline">
                进入跑付收量看板 →
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {paofuBoards.map((b) => (
                <div key={b.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900">{b.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {b.models} · {b.settlementCycle}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-extrabold text-emerald-600 tnum">¥{b.unitPriceCny}</div>
                    <div className="text-[10.5px] text-slate-400">{b.status}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: Submission Audit Log */}
      {tab === "submissions" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-950">
                全部提交与审核公示记录（最近 {submissions.length} 条）
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                审核通过即自动进入上方「🏅 官方认证收录展位」与首页认证展位。
              </p>
            </div>
            <Link
              href="/submit"
              className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
            >
              + 提交我的店铺 / 中转站
            </Link>
          </div>

          <div className="space-y-2.5">
            {submissions.map((sub) => {
              const isApproved = sub.status === "approved";
              const isRejected = sub.status === "rejected";
              const typeLabel =
                sub.subType === "relay" ? "API 中转站" : sub.subType === "paofu" ? "跑付收量台" : "担保发卡店";
              return (
                <div
                  key={sub.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <strong className="text-sm text-slate-950 break-words">{sub.shopName}</strong>
                      <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-bold text-slate-600">
                        {typeLabel}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] text-slate-500">
                        {sub.templateType}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 break-all">
                      渠道：<span className="font-mono text-slate-700">{sub.shopDomain}</span> · 联系：{sub.contactMasked} · 提交于 {sub.createdDate}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {isApproved ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> 已通过收录
                      </span>
                    ) : isRejected ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
                        <XCircle className="h-3.5 w-3.5" /> 暂未通过
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                        <Clock className="h-3.5 w-3.5" /> 人工核验中
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
