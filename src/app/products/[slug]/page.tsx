import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Globe,
  ShieldAlert,
  Tag,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  buildProductJsonLd,
  formatOperatingDays,
  formatRelativeTime,
  rankProductOffers,
} from "@/lib/pricing";
import { PriceTrendChart } from "@/components/PriceTrendChart";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: { offers: { include: { source: true } } },
  });

  if (!product) {
    return { title: "未找到对应商品" };
  }

  const stats = rankProductOffers(product.offers);
  const lowText = stats.lowestPrice ? `当前有货最低 ¥${stats.lowestPrice.toFixed(2)} 起 · ` : "";
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");

  return {
    title: `${product.name}：${lowText}多卡网实时报价与渠道风险核验`,
    description: `${product.summary} 实时对比 ${stats.inStockCount} 家有货渠道报价、官方基准价(${product.officialPriceNote})与近14天历史底价曲线。`,
    keywords: `${product.brand},${product.name},${product.brand}成品号,${product.brand}代充,${product.brand}最低价,AI比价,查AI价`,
    alternates: {
      canonical: `${siteUrl}/products/${product.slug}`,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      offers: {
        include: { source: true },
      },
      snapshots: {
        orderBy: { dateStr: "asc" },
        take: 30,
      },
      articles: {
        orderBy: { publishedAt: "desc" },
      },
    },
  });

  if (!product) {
    notFound();
  }

  const stats = rankProductOffers(product.offers);
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3080").replace(/\/$/, "");
  const jsonLd = buildProductJsonLd(product, stats, siteUrl);

  return (
    <div className="mx-auto max-w-6xl px-3.5 sm:px-4 py-5 sm:py-8 space-y-6 sm:space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* 面包屑导航（手机端防超宽截断） */}
      <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-slate-500 min-w-0">
        <Link href="/" className="shrink-0 inline-flex items-center gap-1 hover:text-blue-600 transition">
          <ArrowLeft className="h-3.5 w-3.5" /> 返回比价雷达
        </Link>
        <span className="shrink-0">/</span>
        <span className="shrink-0">{product.brand}</span>
        <span className="shrink-0">/</span>
        <span className="text-slate-900 font-medium truncate">{product.name}</span>
      </div>

      {/* 顶部标题与四大价格基准卡片 */}
      <section className="rounded-2xl sm:rounded-3xl border border-slate-200 bg-white p-4 sm:p-8 space-y-5 sm:space-y-6 shadow-2xs">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
              {product.brand} · {product.category}
            </span>
            <span className="hidden sm:inline text-xs text-slate-400">标准页面: /products/{product.slug}</span>
          </div>
          <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 leading-snug">{product.name}</h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-4xl">{product.summary}</p>
        </div>

        {/* 4 格核心成本对照指标（手机端 2x2 紧凑并排，一屏看齐 4 个基准） */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 sm:p-4">
            <span className="text-[11px] sm:text-xs font-semibold text-emerald-800">有货最低价</span>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold text-emerald-600">
              {stats.lowestPrice !== null ? `¥${stats.lowestPrice.toFixed(2)}` : "暂无现货"}
            </div>
            <span className="mt-1 block text-[10px] sm:text-[11px] text-emerald-700/80">
              {stats.inStockCount} 个有货渠道
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
            <span className="text-[11px] sm:text-xs font-medium text-slate-500">市场中位价</span>
            <div className="mt-1 text-xl sm:text-2xl font-bold text-blue-600">
              {stats.medianPrice !== null ? `¥${stats.medianPrice.toFixed(2)}` : "-"}
            </div>
            <span className="mt-1 block text-[10px] sm:text-[11px] text-slate-400">
              &lt;35% 自动防钓鱼拦截
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
            <span className="text-[11px] sm:text-xs font-medium text-slate-500">官方正价基准</span>
            <div className="mt-1 text-lg sm:text-xl font-bold text-slate-900">
              ≈ ¥{product.officialPriceCny.toFixed(0)}
            </div>
            <span className="mt-1 block text-[10px] sm:text-[11px] text-slate-500 line-clamp-1">
              {product.officialPriceNote}
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
            <span className="text-[11px] sm:text-xs font-medium text-slate-500 flex items-center gap-1">
              <Globe className="h-3.5 w-3.5 text-amber-500 shrink-0" /> 低价区基准
            </span>
            <div className="mt-1 text-[11px] sm:text-xs font-medium text-slate-700 leading-snug line-clamp-3">
              {product.lowRegionNote || "各区汇率基本与美区持平"}
            </div>
          </div>
        </div>

        {/* 历史底价走势曲线 */}
        <PriceTrendChart points={product.snapshots} />
      </section>

      {/* 核心模块：渠道实时报价表 */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              渠道实时报价表（有货优先 · 按真实到手价升序）
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              同价位区间优先展示公开收录运营时间更久的老店；商业合作渠道单独标注，不篡改自然底价
            </p>
          </div>
          <Link
            href="/submit"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-600 shadow-2xs"
          >
            发现更低价源头店？提交收录 →
          </Link>
        </div>

        {/* 手机端原生竖排商品比价卡片列表（免横滑直购） */}
        <div className="md:hidden space-y-2.5">
          {stats.validInStock.map((offer, idx) => {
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
                  idx === 0 ? "border-emerald-300 ring-1 ring-emerald-200" : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      {offer.stockCount !== null ? `库存 ${offer.stockCount}` : offer.deliveryType}
                    </span>
                    {idx === 0 && (
                      <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        ★ 最低价
                      </span>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-extrabold text-emerald-600 leading-none">
                      ¥{offer.priceCny.toFixed(2)}
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {formatRelativeTime(offer.updatedAt)}
                    </span>
                  </div>
                </div>

                <div className="text-sm font-bold text-slate-900 leading-snug">
                  {offer.rawTitle}
                </div>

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

                {offer.riskNote && (
                  <div className="flex items-start gap-1 text-[11px] text-amber-700 bg-amber-50/70 rounded-lg px-2.5 py-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
                    <span>{offer.riskNote}</span>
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
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-2xs"
                  >
                    前往购买 <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            );
          })}

          {stats.outOfStock.length > 0 && (
            <details className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-500">
              <summary className="cursor-pointer font-semibold text-slate-600">
                已自动沉底 {stats.outOfStock.length} 条暂时缺货记录（点击展开）
              </summary>
              <div className="mt-2.5 space-y-2 pt-2 border-t border-slate-200/80">
                {stats.outOfStock.map((offer) => (
                  <div key={offer.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate">
                      [{offer.source.name}] {offer.rawTitle}
                    </span>
                    <span className="shrink-0 line-through">¥{offer.priceCny.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>

        {/* 桌面端完整渠道比价宽表 */}
        <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">状态与库存</th>
                <th className="px-4 py-3">渠道、资历与客服</th>
                <th className="px-4 py-3">原始商品名与规格标签</th>
                <th className="px-4 py-3">价格</th>
                <th className="px-4 py-3">更新时间</th>
                <th className="px-4 py-3 text-right">核验购买</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.validInStock.map((offer, idx) => {
                let parsedTags: string[] = [];
                try {
                  parsedTags = JSON.parse(offer.tags);
                } catch {
                  parsedTags = [];
                }

                return (
                  <tr key={offer.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-4 whitespace-nowrap align-top">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {offer.stockCount !== null
                          ? `有货库存 ${offer.stockCount}`
                          : `有货 · ${offer.deliveryType}`}
                      </span>
                      {idx === 0 && (
                        <span className="mt-1.5 block text-[11px] font-bold text-emerald-600">
                          ★ 当前全网有货最低
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap align-top">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900">{offer.source.name}</span>
                        {offer.source.isSponsored && (
                          <span
                            title="该渠道含 AFF 或赞助合作披露，仍按真实价格客观排序"
                            className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700"
                          >
                            合作披露
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">
                        {formatOperatingDays(offer.source.firstSeenAt)}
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

                      {offer.riskNote && (
                        <div className="mt-2 flex items-start gap-1.5 text-xs text-amber-700">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
                          <span>风险边界：{offer.riskNote}</span>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap align-top">
                      <div className="text-lg font-extrabold text-emerald-600">
                        ¥{offer.priceCny.toFixed(2)}
                      </div>
                      <div className="text-[11px] text-slate-400">{offer.deliveryType}</div>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap align-top text-xs text-slate-400">
                      {formatRelativeTime(offer.updatedAt)}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap align-top text-right">
                      <a
                        href={`/go/${offer.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition shadow-2xs"
                      >
                        前往购买 <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </td>
                  </tr>
                );
              })}

              {/* 缺货记录沉底 */}
              {stats.outOfStock.map((offer) => (
                <tr key={offer.id} className="bg-slate-50/70 text-slate-400">
                  <td className="px-4 py-3 whitespace-nowrap text-xs">缺货 (库存 0)</td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs">{offer.source.name}</td>
                  <td className="px-4 py-3 text-xs">{offer.rawTitle}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs line-through">
                    ¥{offer.priceCny.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs">
                    {formatRelativeTime(offer.updatedAt)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-xs">
                    不参与最低价
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 底部折叠展示：被防作弊引擎拦截的 ¥1 钓鱼报价 */}
        {stats.baitOffers.length > 0 && (
          <details className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs">
            <summary className="cursor-pointer font-semibold text-amber-800 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              防作弊引擎已自动折叠 {stats.baitOffers.length} 条疑似「¥1 引流 / 补差价 / 教程」异常报价（点击展开查看拦截原因）
            </summary>
            <div className="mt-3 space-y-2 border-t border-amber-200/70 pt-3">
              {stats.baitOffers.map((b) => (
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

      {/* 关联的 AI 避坑指南与评测内链 */}
      {product.articles.length > 0 && (
        <section className="space-y-3 pt-4">
          <h2 className="text-base font-extrabold text-slate-900">
            买前必读：{product.brand} 选号避坑与动态资讯
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {product.articles.map((a) => (
              <Link
                key={a.id}
                href={`/guides/${a.slug}`}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-blue-400 transition"
              >
                <span className="text-[11px] text-blue-600 font-semibold">{a.category}</span>
                <h3 className="mt-1 text-sm font-bold text-slate-900">{a.title}</h3>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2">{a.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
