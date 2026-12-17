import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Cpu, ExternalLink, TrendingDown, Zap } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { rankProductOffers } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await prisma.article.findUnique({ where: { slug } });
  if (!article) return { title: "未找到文章" };
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");
  return {
    title: article.title,
    description: article.summary,
    alternates: {
      canonical: `${siteUrl}/guides/${article.slug}`,
    },
  };
}

export default async function GuideArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [article, featuredRelay, setting] = await cachedQuery(`guide:${slug}`, 90_000, () =>
    Promise.all([
      prisma.article.findUnique({
        where: { slug },
        include: {
          relatedProduct: {
            include: {
              offers: { where: { source: { enabled: true } }, include: { source: true } },
            },
          },
        },
      }),
      prisma.apiRelay.findFirst({
        where: { enabled: true },
        orderBy: [{ isFeatured: "desc" }, { latencyMs: "asc" }],
      }),
      prisma.siteSetting.findUnique({ where: { id: "default" } }).catch(() => null),
    ])
  );

  if (!article) {
    notFound();
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");
  const relatedStats = article.relatedProduct
    ? rankProductOffers(article.relatedProduct.offers)
    : null;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.summary,
    datePublished: new Date(article.publishedAt).toISOString(),
    dateModified: new Date(article.publishedAt).toISOString(),
    author: {
      "@type": "Organization",
      name: setting?.siteName || "查AI价",
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: setting?.siteName || "查AI价",
      url: siteUrl,
    },
    mainEntityOfPage: `${siteUrl}/guides/${article.slug}`,
  };

  const blocks = article.contentMd.split(/\n\n+/);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <Link
        href="/guides"
        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> 返回 AI 资讯与避坑列表
      </Link>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* 左侧白底正文区 */}
        <article className="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 sm:p-9 space-y-5 shadow-2xs">
          <div className="space-y-2 border-b border-slate-100 pb-5">
            <span className="rounded-md bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
              {article.category}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
              {article.title}
            </h1>
            <p className="text-xs text-slate-400">
              发布日期：{new Date(article.publishedAt).toISOString().slice(0, 10)} · 查AI价实时数据引擎核验
            </p>
          </div>

          <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
            {blocks.map((block, i) => {
              const trimmed = block.trim();
              if (trimmed.startsWith("### ")) {
                return (
                  <h3 key={i} className="pt-2 text-base font-extrabold text-slate-900">
                    {trimmed.replace(/^###\s+/, "")}
                  </h3>
                );
              }
              if (trimmed.split("\n").every((l) => /^(-|\d+\.)\s+/.test(l.trim()))) {
                return (
                  <ul key={i} className="space-y-2 pl-4 list-disc text-slate-700">
                    {trimmed.split("\n").map((line, j) => (
                      <li
                        key={j}
                        dangerouslySetInnerHTML={{
                          __html: formatInlineMarkdown(line.replace(/^(-|\d+\.)\s+/, "")),
                        }}
                      />
                    ))}
                  </ul>
                );
              }
              return (
                <p
                  key={i}
                  dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(trimmed) }}
                />
              );
            })}
          </div>
        </article>

        {/* 右侧吸顶实时比价 + #1 严选中转 + 微信群转化卡片组 */}
        <aside className="space-y-4">
          <div className="sticky top-20 space-y-4">
            {article.relatedProduct && relatedStats && (
              <div className="rounded-3xl border border-emerald-200 bg-white p-5 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <TrendingDown className="h-4 w-4" /> 本文关联实时底价
                  </span>
                  <span className="text-[11px] text-slate-400">
                    官方 ¥{article.relatedProduct.officialPriceCny.toFixed(0)}
                  </span>
                </div>

                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {article.relatedProduct.name}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-emerald-600">
                      {relatedStats.lowestPrice
                        ? `¥${relatedStats.lowestPrice.toFixed(2)}`
                        : "暂无现货"}
                    </span>
                    <span className="text-xs text-slate-500">
                      起（共 {relatedStats.inStockCount} 家现货）
                    </span>
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <span className="text-[11px] font-medium text-slate-500 block">
                    当前有货低价前 3 渠道：
                  </span>
                  {relatedStats.validInStock.slice(0, 3).map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 truncate">{o.source.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">{o.rawTitle}</div>
                      </div>
                      <a
                        href={`/go/${o.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700 transition"
                      >
                        ¥{o.priceCny.toFixed(1)} <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ))}
                </div>

                <Link
                  href={`/products/${article.relatedProduct.slug}`}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition"
                >
                  查看完整渠道比价表与走势图 <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {featuredRelay && (
              <div className="rounded-3xl border border-blue-200 bg-gradient-to-br from-white to-blue-50/50 p-5 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <Zap className="h-3 w-3" /> #1 严选 API 中转
                  </span>
                  <span className="text-xs font-bold text-emerald-600">
                    在线 {featuredRelay.latencyMs ?? 28}ms
                  </span>
                </div>
                <div className="font-extrabold text-slate-900 text-sm">
                  {featuredRelay.name}
                </div>
                <div className="text-xs text-slate-600 leading-relaxed">
                  等价官方 $1 折算仅{" "}
                  <strong className="text-blue-700 text-sm">
                    ¥{(featuredRelay.rechargeRateCny * featuredRelay.claudeRatio).toFixed(2)}
                  </strong>{" "}
                  · Claude {featuredRelay.claudeRatio}x / GPT {featuredRelay.gptRatio}x
                  {featuredRelay.freeCreditNote ? ` · ${featuredRelay.freeCreditNote}` : ""}
                </div>
                <div className="flex gap-2">
                  <a
                    href={`/go/relay/${featuredRelay.id}?from=guide_${article.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
                  >
                    直达官网测速 <ExternalLink className="h-3 w-3" />
                  </a>
                  <Link
                    href="/relays"
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Cpu className="h-3.5 w-3.5 text-blue-600" /> 全榜
                  </Link>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function formatInlineMarkdown(text: string): string {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const withBold = escaped.replace(
    /\*\*([^*]+)\*\*/g,
    '<strong class="text-slate-900 font-bold">$1</strong>'
  );
  const withCode = withBold.replace(
    /`([^`]+)`/g,
    '<code class="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono text-blue-700">$1</code>'
  );
  return withCode.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g,
    '<a href="$2" class="text-blue-600 font-semibold hover:underline">$1</a>'
  );
}
