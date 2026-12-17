"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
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

export interface PublicDirectoryShop {
  id: string;
  name: string;
  baseUrl: string;
  group: "escrow_16688" | "escrow_liandong" | "standalone";
  isEscrow: boolean;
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
  shops,
  relays,
  paofuBoards,
  submissions,
}: {
  shops: PublicDirectoryShop[];
  relays: PublicDirectoryRelay[];
  paofuBoards: PublicDirectoryPaofu[];
  submissions: PublicSubmissionRecord[];
}) {
  const [tab, setTab] = useState<"shops" | "relays" | "submissions">("shops");
  const [platformFilter, setPlatformFilter] = useState<"all" | "escrow_16688" | "escrow_liandong">("all");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(48);

  const count16688 = useMemo(() => shops.filter((s) => s.group === "escrow_16688").length, [shops]);
  const countLiandong = useMemo(() => shops.filter((s) => s.group === "escrow_liandong").length, [shops]);
  const pendingCount = useMemo(() => submissions.filter((s) => s.status === "pending").length, [submissions]);
  const approvedSubCount = useMemo(() => submissions.filter((s) => s.status === "approved").length, [submissions]);

  const filteredShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shops.filter((s) => {
      if (platformFilter !== "all" && s.group !== platformFilter) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.baseUrl.toLowerCase().includes(q);
    });
  }, [shops, platformFilter, query]);

  const shownShops = filteredShops.slice(0, visibleCount);

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-5 py-6 sm:py-8 space-y-6 overflow-x-clip">
      {/* Header Banner */}
      <section className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-blue-50/40 to-slate-50 p-5 sm:p-8 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-bold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              全网公开渠道名录 · 严格收录担保店
            </span>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 font-semibold text-blue-700">
              24/7 自动巡检库存与价格
            </span>
          </div>
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-blue-700 transition"
          >
            <PlusCircle className="h-3.5 w-3.5" /> 免费申请收录我的店铺 / 中转站
          </Link>
        </div>

        <div className="space-y-2 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
            查AI价 全网已收录渠道总目录 &amp; 商家投稿审核公示
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            公开展示本站当前接入实时监控的 <strong>{shops.length} 家大平台担保卡网</strong>（16688 / 链动系）、
            <strong>{relays.length} 家 AI API 中转站</strong>、<strong>{paofuBoards.length} 家跑付收量号台</strong>，以及全部社区自主投稿的实时审核进度。
          </p>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">已收录担保店铺</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-950 tnum">{shops.length} 家</div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              16688 ({count16688}) · 链动系 ({countLiandong})
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">在线探活 API 中转</div>
            <div className="mt-1 text-2xl font-extrabold text-blue-700 tnum">{relays.length} 家</div>
            <div className="mt-0.5 text-[11px] text-slate-500">每 20 分钟真实 HTTP 延迟测速</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">活跃跑付收量号台</div>
            <div className="mt-1 text-2xl font-extrabold text-amber-600 tnum">{paofuBoards.length} 家</div>
            <div className="mt-0.5 text-[11px] text-slate-500">闲置 Claude / Gemini / 豆包额度变现</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">社区自主投稿公示</div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-600 tnum">{submissions.length} 条</div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              已通过 {approvedSubCount} · 审核中 {pendingCount}
            </div>
          </div>
        </div>
      </section>

      {/* Main Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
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
          担保卡网名录 ({shops.length})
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
          API 中转与跑付台 ({relays.length + paofuBoards.length})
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
          最新投稿审核公示 ({submissions.length})
        </button>
      </div>

      {/* TAB 1: 238+ Escrow Shops */}
      {tab === "shops" && (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              {[
                { k: "all", label: `全部担保店 (${shops.length})` },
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

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-white text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">店铺名称</th>
                  <th className="px-4 py-3">担保平台</th>
                  <th className="px-4 py-3 text-right">在售 AI 报价</th>
                  <th className="px-4 py-3">收录资历</th>
                  <th className="px-4 py-3">采集状态</th>
                  <th className="px-4 py-3 text-right">核验入口</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shownShops.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{s.name}</div>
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
                    <td className="px-4 py-3 text-xs text-slate-500 tnum">公开收录 {s.firstSeenDays} 天</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> 实时监控中
                      </span>
                    </td>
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

          {/* Mobile Native Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {shownShops.map((s) => (
              <div key={s.id} className="p-3.5 flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <strong className="text-[13px] text-slate-900 break-words">{s.name}</strong>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0 text-[10px] font-bold text-emerald-700">
                      {s.label}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 tnum">
                    {s.offerCount} 条报价 · 收录 {s.firstSeenDays} 天
                  </div>
                  <div className="text-[10.5px] text-slate-400 truncate">{s.baseUrl}</div>
                </div>
                <a
                  href={s.baseUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800"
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

      {/* TAB 2: Relays + Paofu */}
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
                    <div className="flex items-center gap-1.5">
                      <strong className="text-sm text-slate-900 truncate">{r.name}</strong>
                      {r.isFeatured && (
                        <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          严选 #1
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

      {/* TAB 3: Public Submissions Audit Log */}
      {tab === "submissions" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-950">
                社区自助投稿 &amp; 审核进度公示（最近 {submissions.length} 条）
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                联系方式已自动脱敏处理；审核通过的担保店铺将接入 24/7 自动巡检并进入全网比价榜。
              </p>
            </div>
            <Link
              href="/submit"
              className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
            >
              + 提交我的店铺 / 中转站
            </Link>
          </div>

          {submissions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
              暂无公开投稿记录，欢迎成为首位提交收录的优质渠道！
            </div>
          ) : (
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
                        渠道域名：<span className="font-mono text-slate-700">{sub.shopDomain}</span> · 联系：{sub.contactMasked} · 提交于 {sub.createdDate}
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
          )}
        </section>
      )}
    </div>
  );
}
