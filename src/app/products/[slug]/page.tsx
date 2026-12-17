import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Cpu, ExternalLink, Globe, Zap } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { getApprovedUrlKeys, normalizeUrlKey } from "@/lib/approved-directory";
import {
  buildProductJsonLd,
  classifyShopPlatform,
  isMicroPriceSku,
  rankProductOffers,
  type OfferWithSource,
} from "@/lib/pricing";
import { PriceTrendChart } from "@/components/PriceTrendChart";
import {
  ProductOffersClient,
  type SerializedOfferItem,
} from "@/components/ProductOffersClient";

export const dynamic = "force-dynamic";

function serializeOffers(list: OfferWithSource[], approvedKeys?: Set<string>): SerializedOfferItem[] {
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
      isOfficialListed: Boolean(
        approvedKeys &&
          (approvedKeys.has(normalizeUrlKey(o.source.scrapeUrl)) ||
            approvedKeys.has(normalizeUrlKey(o.source.baseUrl)))
      ),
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


async function getProductWithDetails(slug: string) {
  return cachedQuery(`product:${slug}`, 60_000, () =>
    prisma.product.findUnique({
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
          select: {
            id: true,
            slug: true,
            title: true,
            category: true,
            summary: true,
            publishedAt: true,
          },
        },
      },
    })
  );
}

async function getFeaturedRelay() {
  return cachedQuery("relay:featured", 60_000, () =>
    prisma.apiRelay.findFirst({
      where: { enabled: true },
      orderBy: [{ isFeatured: "desc" }, { latencyMs: "asc" }],
    })
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductWithDetails(slug);

  if (!product) {
    return { title: "未找到对应商品" };
  }

  const stats = rankProductOffers(product.offers, { allowMicroPrice: isMicroPriceSku(product.officialPriceCny) });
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
  const [product, featuredRelay, approvedKeys] = await Promise.all([
    getProductWithDetails(slug),
    getFeaturedRelay(),
    getApprovedUrlKeys(),
  ]);

  if (!product) {
    notFound();
  }

  const stats = rankProductOffers(product.offers, { allowMicroPrice: isMicroPriceSku(product.officialPriceCny) });
  const escrowSorted = stats.validInStock.filter((o) => classifyShopPlatform(o.source).isEscrow);
  const standaloneSorted = stats.validInStock.filter((o) => !classifyShopPlatform(o.source).isEscrow);
  const cappedValid = [...escrowSorted.slice(0, 120), ...standaloneSorted.slice(0, 30)];
  const serializedValid = serializeOffers(cappedValid, approvedKeys);
  const serializedOut = serializeOffers(stats.outOfStock.slice(0, 30), approvedKeys);
  const serializedBait = serializeOffers(stats.baitOffers.slice(0, 30), approvedKeys);

  const escrowValid = serializedValid.filter((o) => o.isEscrow);
  const standaloneCount = serializedValid.length - escrowValid.length;
  const headlinePrice = escrowValid[0]?.priceCny ?? stats.lowestPrice;

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");
  const productLd = buildProductJsonLd(product, stats, siteUrl);
  const lowVal = stats.lowestPrice;
  const lowTxt = lowVal !== null ? `¥${lowVal < 10 ? lowVal.toFixed(2) : lowVal.toFixed(1)}` : "实时更新中";
  const jsonLd = [
    productLd,
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "首页", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: product.brand, item: `${siteUrl}/` },
        { "@type": "ListItem", position: 3, name: product.name, item: `${siteUrl}/products/${product.slug}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: `${product.name}目前全网大平台担保最低价是多少？`,
          acceptedAnswer: {
            "@type": "Answer",
            text: `截至实时监测，${product.name}在 16688 与链动系担保店铺的现货最低价为 ${lowTxt}（官方参考约 ¥${Math.round(product.officialPriceCny)}），当前共有 ${stats.inStockCount} 条现货报价并已自动拦截 ${stats.baitOffers.length} 条异常钓鱼单。`,
          },
        },
        {
          "@type": "Question",
          name: `不想买第三方成品号，如何给自己的 ${product.brand} 官号防封自充？`,
          acceptedAnswer: {
            "@type": "Answer",
            text: `可以通过查AI价实测收录的 ZovoCard 国际虚拟卡（专属邀请码 FM2RZZUF）或美区/菲区 Apple 礼品卡给自己的官方账号直接绑卡订阅，完整保留聊天记录与账单。`,
          },
        },
        {
          "@type": "Question",
          name: `高频写代码或 API 调用选择订阅还是企业中转更划算？`,
          acceptedAnswer: {
            "@type": "Answer",
            text: `如果是 Claude Code / Codex / Cursor 重度编码用户，按量使用 TTKey 等低倍率企业 API 中转（GPT 0.15x / Claude 0.30x）通常比多份官方订阅节省 60% 以上且零封号风险。`,
          },
        },
      ],
    },
  ];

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

      {/* 三种购买路径对比（一鱼三吃：16688 低价买号 + ZovoCard 官号防封 + TTKey 高频 API） */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 flex flex-col justify-between gap-2">
          <div>
            <span className="inline-block rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700">
              路径 1 · 追求极低价
            </span>
            <div className="mt-1.5 text-sm font-extrabold text-slate-950">16688 / 链动担保现货</div>
            <div className="mt-1 text-xl font-extrabold text-emerald-600 tnum">
              {headlinePrice !== null ? `¥${headlinePrice.toFixed(1)} 起` : "查看下方"}
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              下方汇总 {stats.inStockCount} 条实时有货报价（精选低价前 120 条极速加载）
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 flex flex-col justify-between gap-3">
          <div>
            <span className="inline-block rounded-full border border-amber-200 bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-amber-700">
              路径 2 · 官号防封自充
            </span>
            <div className="mt-1.5 text-sm font-extrabold text-slate-950">ZovoCard 虚拟卡直充</div>
            <div className="mt-1 text-xl font-extrabold text-slate-900 tnum">
              ≈ ¥{Math.round(product.officialPriceCny * 1.02)}
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              自己官号绑卡不丢记录 · 专属邀请码 <strong className="font-mono">FM2RZZUF</strong>
            </p>
          </div>
          <a
            href={`/go/vcard/zovocard?from=product_${product.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-blue-500 hover:text-blue-700 transition"
          >
            去 ZovoCard 极速开卡 <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {featuredRelay && (
          <div className="rounded-2xl border-2 border-blue-600/80 bg-gradient-to-br from-blue-50/80 via-white to-indigo-50/60 p-4 flex flex-col justify-between gap-3 shadow-2xs">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-700 px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                  <Zap className="h-3 w-3" /> 路径 3 · 写代码最省
                </span>
                <span className="text-[11px] font-bold text-emerald-600 tnum">
                  在线 {featuredRelay.latencyMs ?? 120}ms
                </span>
              </div>
              <div className="mt-1.5 text-sm font-extrabold text-slate-950">{featuredRelay.name}</div>
              <div className="mt-1 text-xl font-extrabold text-blue-700 tnum">
                GPT {featuredRelay.gptRatio}x · Claude {featuredRelay.claudeRatio}x
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                1元=1刀按量计费不封号，高频写代码月省 60%+
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`/go/relay/${featuredRelay.id}?from=product_${product.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-slate-950 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
              >
                直达 TTKey <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/calculator"
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Cpu className="h-3.5 w-3.5 text-blue-600" /> 算省钱
              </Link>
            </div>
          </div>
        )}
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 min-w-0">
            {product.articles.map((a) => (
              <Link
                key={a.id}
                href={`/guides/${a.slug}`}
                className="block min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-blue-400 transition"
              >
                <span className="text-[11px] text-blue-600 font-semibold">{a.category}</span>
                <h3 className="mt-1 text-sm font-bold text-slate-900 break-words [overflow-wrap:anywhere]">{a.title}</h3>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2 break-words [overflow-wrap:anywhere]">{a.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
