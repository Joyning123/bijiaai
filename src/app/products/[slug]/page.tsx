import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Globe } from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  buildProductJsonLd,
  classifyShopPlatform,
  rankProductOffers,
  type OfferWithSource,
} from "@/lib/pricing";
import { PriceTrendChart } from "@/components/PriceTrendChart";
import {
  ProductOffersClient,
  type SerializedOfferItem,
} from "@/components/ProductOffersClient";

export const dynamic = "force-dynamic";

function serializeOffers(list: OfferWithSource[]): SerializedOfferItem[] {
  return list.map((o) => {
    const meta = classifyShopPlatform(o.source);
    return {
      id: o.id,
      rawTitle: o.rawTitle,
      priceCny: o.priceCny,
      inStock: o.inStock,
      stockCount: o.stockCount,
      deliveryType: o.deliveryType,
      tags: o.tags,
      riskNote: o.riskNote,
      isBait: o.isBait,
      baitReason: o.baitReason,
      updatedAt: o.updatedAt.toISOString(),
      platformGroup: meta.group,
      isEscrow: meta.isEscrow,
      platformBadge: meta.badge,
      source: {
        id: o.source.id,
        name: o.source.name,
        baseUrl: o.source.baseUrl,
        scrapeUrl: o.source.scrapeUrl,
        merchantContact: o.source.merchantContact,
        isSponsored: o.source.isSponsored,
        firstSeenAt: o.source.firstSeenAt.toISOString(),
      },
    };
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      offers: {
        where: { source: { enabled: true } },
        include: { source: true },
      },
    },
  });

  if (!product) {
    return { title: "未找到对应商品" };
  }

  const stats = rankProductOffers(product.offers);
  const escrowValid = stats.validInStock.filter((o) => classifyShopPlatform(o.source).isEscrow);
  const headlineLowest = escrowValid[0]?.priceCny ?? stats.lowestPrice;
  const lowText = headlineLowest ? `平台担保店最低 ¥${headlineLowest.toFixed(2)} 起 · ` : "";
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");

  return {
    title: `${product.name}：${lowText}16688与链动担保店实时比价`,
    description: `${product.summary} 严格区分 16688/链动平台担保店与个人独立站风险，实时对比 ${stats.inStockCount} 家有货渠道报价与近14天历史底价曲线。`,
    keywords: `${product.brand},${product.name},${product.brand}成品号,${product.brand}代充,${product.brand}最低价,16688发卡,链动小铺,查AI价`,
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
        where: { source: { enabled: true } },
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
  const serializedValid = serializeOffers(stats.validInStock);
  const serializedOut = serializeOffers(stats.outOfStock);
  const serializedBait = serializeOffers(stats.baitOffers);

  const escrowValid = serializedValid.filter((o) => o.isEscrow);
  const standaloneCount = serializedValid.length - escrowValid.length;
  const headlinePrice = escrowValid[0]?.priceCny ?? stats.lowestPrice;

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");
  const jsonLd = buildProductJsonLd(product, stats, siteUrl);

  return (
    <div className="mx-auto max-w-6xl px-3.5 sm:px-4 py-5 sm:py-8 space-y-6 sm:space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* 面包屑导航 */}
      <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-slate-500 min-w-0">
        <Link
          href="/"
          className="shrink-0 inline-flex items-center gap-1 hover:text-blue-600 transition"
        >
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
            <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              🛡️ 已开启平台担保店 / 个人独立站风险隔离
            </span>
          </div>
          <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
            {product.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-4xl">
            {product.summary}
          </p>
        </div>

        {/* 4 格核心成本对照指标 */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 sm:p-4">
            <span className="text-[11px] sm:text-xs font-semibold text-emerald-800">
              {escrowValid.length > 0 ? "🛡️ 担保店有货最低价" : "有货最低价"}
            </span>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold text-emerald-600">
              {headlinePrice !== null ? `¥${headlinePrice.toFixed(2)}` : "暂无现货"}
            </div>
            <span className="mt-1 block text-[10px] sm:text-[11px] text-emerald-700/80">
              {standaloneCount > 0
                ? `担保店 ${escrowValid.length} 条 · 独立站 ${standaloneCount} 条(已隔离)`
                : `${escrowValid.length} 个平台担保渠道有货`}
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

      {/* 核心模块：16688 & 链动寄售担保专区 vs 个人独立自建网站严格隔离 */}
      <ProductOffersClient
        validInStock={serializedValid}
        outOfStock={serializedOut}
        baitOffers={serializedBait}
      />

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
