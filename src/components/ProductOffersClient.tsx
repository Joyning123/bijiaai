"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  Tag,
} from "lucide-react";
import {
  classifyShopPlatform,
  formatOperatingDays,
  formatRelativeTime,
  type ShopGroupType,
} from "@/lib/pricing";

export interface SerializedOfferItem {
  id: string;
  rawTitle: string;
  priceCny: number;
  inStock: boolean;
  stockCount: number | null;
  deliveryType: string;
  tags: string;
  riskNote: string | null;
  isBait: boolean;
  baitReason: string | null;
  updatedAt: string;
  platformGroup: ShopGroupType;
  isEscrow: boolean;
  isOfficialListed?: boolean;
  platformBadge: string;
  source: {
    id: string;
    name: string;
    baseUrl: string;
    scrapeUrl: string;
    merchantContact: string | null;
    isSponsored: boolean;
    firstSeenAt: string;
  };
}

export function ProductOffersClient({
  validInStock,
  outOfStock,
  baitOffers,
}: {
  validInStock: SerializedOfferItem[];
  outOfStock: SerializedOfferItem[];
  baitOffers: SerializedOfferItem[];
}) {
  const escrowOffers = validInStock.filter((o) => o.isEscrow);
  const s16688Offers = validInStock.filter((o) => o.platformGroup === "escrow_16688");
  const liandongOffers = validInStock.filter((o) => o.platformGroup === "escrow_liandong");
  const standaloneOffers = validInStock.filter((o) => !o.isEscrow);

  // 默认优先只展示大平台担保店（若某冷门商品暂无担保店有货，才回退展示独立站并高亮风险警告）
  const [tab, setTab] = useState<"escrow_all" | "escrow_16688" | "escrow_liandong" | "standalone">(
    escrowOffers.length > 0 ? "escrow_all" : "standalone"
  );
  const [visibleCount, setVisibleCount] = useState<number>(24);
  const switchTab = (next: "escrow_all" | "escrow_16688" | "escrow_liandong" | "standalone") => {
    setTab(next);
    setVisibleCount(24);
  };

  const activeList =
    tab === "escrow_all"
      ? escrowOffers
      : tab === "escrow_16688"
        ? s16688Offers
        : tab === "escrow_liandong"
          ? liandongOffers
          : standaloneOffers;

  const isViewingStandalone = tab === "standalone";

  function renderPlatformPill(offer: SerializedOfferItem) {
    if (offer.platformGroup === "escrow_16688") {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
          {offer.platformBadge}
        </span>
      );
    }
    if (offer.platformGroup === "escrow_liandong") {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-700">
          {offer.platformBadge}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-800">
        {offer.platformBadge}
      </span>
    );
  }

  function renderOffersView(list: SerializedOfferItem[], standaloneMode: boolean, paginate = false) {
    if (list.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          当前分组下暂无现货报价，可点击上方其他渠道分组查看。
        </div>
      );
    }

    const visibleList = paginate ? list.slice(0, visibleCount) : list;
    const remaining = list.length - visibleList.length;
    return (
      <>
        {/* 手机端原生竖排商品比价卡片列表 */}
        <div className="md:hidden space-y-2.5">
          {visibleList.map((offer, idx) => {
            let parsedTags: string[] = [];
            try {
              parsedTags = JSON.parse(offer.tags);
            } catch {
              parsedTags = [];
            }
            return (
              <div
                key={offer.id}
                className={`rounded-2xl border bg-white p-3.5 shadow-2xs space-y-2.5 ${
                  standaloneMode
                    ? "border-amber-200"
                    : idx === 0
                      ? "border-emerald-300 ring-1 ring-emerald-200"
                      : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    {renderPlatformPill(offer)}
                      {offer.isOfficialListed && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          🏅 官方收录
                        </span>
                      )}
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      {offer.stockCount !== null ? `库存 ${offer.stockCount}` : offer.deliveryType}
                    </span>
                    {!standaloneMode && idx === 0 && (
                      <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        ★ 担保最低价
                      </span>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-lg font-extrabold leading-none ${
                        standaloneMode ? "text-amber-700" : "text-emerald-600"
                      }`}
                    >
                      ¥{offer.priceCny.toFixed(2)}
                    </div>
                    <span suppressHydrationWarning className="text-[10px] text-slate-400">
                      {formatRelativeTime(new Date(offer.updatedAt))}
                    </span>
                  </div>
                </div>

                <div className="text-sm font-bold text-slate-900 leading-snug break-words [overflow-wrap:anywhere]">{offer.rawTitle}</div>

                {parsedTags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {parsedTags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-0.5 rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700"
                      >
                        <Tag className="h-2.5 w-2.5 text-blue-600" />
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {standaloneMode && (
                  <div className="flex items-start gap-1 text-[11px] text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1.5 border border-amber-200/70">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600" />
                    <span>个人独立域名网站，无第三方寄售平台压款担保，请勿大额囤货。</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 truncate">
                      {offer.source.name}
                    </div>
                    {offer.source.merchantContact && (
                      <div className="text-[10px] text-blue-600 truncate">
                        {offer.source.merchantContact}
                      </div>
                    )}
                  </div>
                  <a
                    href={`/go/${offer.id}`}
                    className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-2xs touch-manipulation active:scale-95 transition ${
                      standaloneMode
                        ? "bg-amber-600 active:bg-amber-700"
                        : "bg-blue-600 active:bg-blue-700"
                    }`}
                  >
                    {standaloneMode ? "谨慎核验" : "前往购买"} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {/* 桌面端完整渠道比价宽表 */}
        <div
          className={`hidden md:block overflow-x-auto rounded-2xl border bg-white shadow-2xs ${
            standaloneMode ? "border-amber-200" : "border-slate-200"
          }`}
        >
          <table className="w-full text-left text-sm">
            <thead
              className={`border-b text-xs font-semibold ${
                standaloneMode
                  ? "border-amber-200 bg-amber-50/60 text-amber-900"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              <tr>
                <th className="px-4 py-3">平台担保属性 & 库存</th>
                <th className="px-4 py-3">店铺名称 & 客服</th>
                <th className="px-4 py-3">原始商品名与规格标签</th>
                <th className="px-4 py-3">价格</th>
                <th className="px-4 py-3">更新时间</th>
                <th className="px-4 py-3 text-right">核验购买</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleList.map((offer, idx) => {
                let parsedTags: string[] = [];
                try {
                  parsedTags = JSON.parse(offer.tags);
                } catch {
                  parsedTags = [];
                }

                return (
                  <tr key={offer.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-4 whitespace-nowrap align-top space-y-1.5">
                      <div>{renderPlatformPill(offer)}
                      {offer.isOfficialListed && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          🏅 官方收录
                        </span>
                      )}</div>
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {offer.stockCount !== null
                            ? `有货库存 ${offer.stockCount}`
                            : `有货 · ${offer.deliveryType}`}
                        </span>
                      </div>
                      {!standaloneMode && idx === 0 && (
                        <span className="block text-[11px] font-bold text-emerald-600">
                          ★ 平台担保最低价
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap align-top">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900">{offer.source.name}</span>
                        {offer.source.isSponsored && (
                          <span className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                            合作披露
                          </span>
                        )}
                      </div>
                      <div suppressHydrationWarning className="mt-1 text-[11px] text-slate-400">
                        {formatOperatingDays(new Date(offer.source.firstSeenAt))}
                      </div>
                      {offer.source.merchantContact && (
                        <div className="mt-0.5 text-[11px] font-medium text-blue-600">
                          客服：{offer.source.merchantContact}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-4 max-w-md align-top">
                      <div className="font-semibold text-slate-900 leading-snug">
                        {offer.rawTitle}
                      </div>

                      {parsedTags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {parsedTags.map((t) => (
                            <span
                              key={t}
                              className="inline-flex items-center gap-1 rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                            >
                              <Tag className="h-2.5 w-2.5 text-blue-600" />
                              {t}
                            </span>
                          ))}
                        </div>
                      )}

                      {standaloneMode ? (
                        <div className="mt-2 flex items-start gap-1.5 text-xs text-amber-800">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600" />
                          <span>无寄售平台压款担保（直付个人站长），建议小额单月即买即用</span>
                        </div>
                      ) : (
                        offer.riskNote && (
                          <div className="mt-2 flex items-start gap-1.5 text-xs text-amber-700">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
                            <span>风险边界：{offer.riskNote}</span>
                          </div>
                        )
                      )}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap align-top">
                      <div
                        className={`text-lg font-extrabold ${
                          standaloneMode ? "text-amber-700" : "text-emerald-600"
                        }`}
                      >
                        ¥{offer.priceCny.toFixed(2)}
                      </div>
                      <div className="text-[11px] text-slate-400">{offer.deliveryType}</div>
                    </td>

                    <td suppressHydrationWarning className="px-4 py-4 whitespace-nowrap align-top text-xs text-slate-400">
                      {formatRelativeTime(new Date(offer.updatedAt))}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap align-top text-right">
                      <a
                        href={`/go/${offer.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition shadow-2xs ${
                          standaloneMode
                            ? "bg-amber-600 hover:bg-amber-700"
                            : "bg-blue-600 hover:bg-blue-700"
                        }`}
                      >
                        {standaloneMode ? "谨慎核验" : "前往购买"}{" "}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {paginate && remaining > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVisibleCount((n) => n + 30)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:border-blue-400 hover:text-blue-700 shadow-2xs transition"
            >
              展开更多现货报价（还有 {remaining} 条）
            </button>
            <button
              type="button"
              onClick={() => setVisibleCount(list.length)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              一次全部展开 ({list.length})
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <section className="space-y-5 min-w-0 max-w-full overflow-x-clip">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
            渠道实时报价表（大平台寄售担保店与个人独立站严格分区）
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            全站已开启风控过滤：仅收录 <strong>16688 数字商城</strong> 与 <strong>链动小铺/猫卡系寄售平台</strong>（平台统一收银压款、支持订单投诉冻结），高风险个人自建独立发卡站已全量拦截下架。
          </p>
        </div>
        <Link
          href="/submit"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-600 shadow-2xs"
        >
          发现更低价担保店？提交收录 →
        </Link>
      </div>

      {/* 渠道安全分组切换栏 */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <button
          type="button"
          onClick={() => switchTab("escrow_all")}
          className={`shrink-0 rounded-xl px-3.5 py-2 transition ${
            tab === "escrow_all"
              ? "bg-emerald-600 text-white shadow-xs"
              : "border border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100"
          }`}
        >
          🛡️ 全部平台担保店 ({escrowOffers.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab("escrow_16688")}
          className={`shrink-0 rounded-xl px-3.5 py-2 transition ${
            tab === "escrow_16688"
              ? "bg-slate-900 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          16688 商城担保 ({s16688Offers.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab("escrow_liandong")}
          className={`shrink-0 rounded-xl px-3.5 py-2 transition ${
            tab === "escrow_liandong"
              ? "bg-slate-900 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          链动 / 寄售担保 ({liandongOffers.length})
        </button>
        {standaloneOffers.length > 0 && (
          <button
            type="button"
            onClick={() => switchTab("standalone")}
            className={`shrink-0 rounded-xl px-3.5 py-2 transition ${
              tab === "standalone"
                ? "bg-amber-600 text-white shadow-xs"
                : "border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
            }`}
          >
            ⚠️ 个人独立自建网站 ({standaloneOffers.length})
          </button>
        )}
      </div>

      {/* 当切换到个人独立自建网站时，强制显示醒目高风险警示框 */}
      {isViewingStandalone && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-1">
          <div className="font-extrabold text-sm flex items-center gap-1.5 text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            高风险渠道警示：以下均为个人独立自建发卡网站（无 16688 / 链动平台压款担保）
          </div>
          <p className="text-amber-900/90 leading-relaxed">
            个人独立网站的收款直接进入站长私人账户，一旦出现黑卡掉订阅或站长关站跑路，无第三方寄售平台可投诉冻结资金。强烈建议优先选购上方【🛡️ 16688 / 链动平台担保店】；若确需在独立站购买，请仅买单月小额卡并即买即用！
          </p>
        </div>
      )}

      {/* 当前选中分组的主列表 */}
      {renderOffersView(activeList, isViewingStandalone, true)}

      {/* 当默认停留在平台担保店视图时，底部额外提供折叠的「个人独立自建站」隔离区，既不混排又能查阅 */}
      {!isViewingStandalone && standaloneOffers.length > 0 && (
        <details className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 text-xs">
          <summary className="cursor-pointer font-bold text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              已单独隔离 {standaloneOffers.length} 条「个人独立自建网站」报价（无平台资金担保 · 风险较高，点击展开查看）
            </span>
            <span className="text-[11px] font-semibold text-amber-700 underline">展开风险隔离区</span>
          </summary>
          <div className="mt-4 space-y-3 border-t border-amber-200/80 pt-4">
            {renderOffersView(standaloneOffers, true)}
          </div>
        </details>
      )}

      {/* 缺货记录折叠区 */}
      {outOfStock.length > 0 && (
        <details className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
          <summary className="cursor-pointer font-semibold text-slate-600">
            已自动沉底 {outOfStock.length} 条暂时缺货记录（不参与最低价计算，点击展开）
          </summary>
          <div className="mt-3 space-y-2 pt-3 border-t border-slate-200/80">
            {outOfStock.map((offer) => {
              const meta = classifyShopPlatform(offer.source);
              return (
                <div
                  key={offer.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                >
                  <span className="truncate">
                    [{meta.shortLabel} · {offer.source.name}] {offer.rawTitle}
                  </span>
                  <span className="shrink-0 line-through">¥{offer.priceCny.toFixed(2)}</span>
                </div>
              );
            })}
          </div>
        </details>
      )}

      {/* 底部折叠展示：被防作弊引擎拦截的 ¥1 钓鱼报价 */}
      {baitOffers.length > 0 && (
        <details className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs">
          <summary className="cursor-pointer font-semibold text-amber-800 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            防作弊引擎已自动折叠 {baitOffers.length} 条疑似「¥1 引流 / 补差价 / 教程」异常报价（点击展开查看拦截原因）
          </summary>
          <div className="mt-3 space-y-2 border-t border-amber-200/70 pt-3">
            {baitOffers.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white border border-amber-100 px-3 py-2 text-slate-600"
              >
                <div>
                  <span className="text-slate-900 font-semibold">[{b.source.name}]</span>{" "}
                  {b.rawTitle}（标价 ¥{b.priceCny.toFixed(2)}）
                </div>
                <span className="text-amber-700 font-medium">拦截原因：{b.baitReason}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
