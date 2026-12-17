import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Search, TrendingDown } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { classifyShopPlatform, rankProductOffers } from "@/lib/pricing";

export const metadata: Metadata = {
  alternates: { canonical: "/guides" },
  title: "AI 综合资讯、每日底价日报与订阅避坑指南",
  description:
    "实时聚合最新 AI 模型动态、每日全网底价盘点与买前避坑评测，每篇指南均自动关联站内对应订阅现货最低价。",
};

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

async function getGuidesData() {
  return cachedQuery("guides:all:v2", 90_000, async () => {
    const [articles, products, featuredRelay] = await Promise.all([
      prisma.article.findMany({
        orderBy: { publishedAt: "desc" },
        select: {
          id: true,
          slug: true,
          title: true,
          summary: true,
          category: true,
          publishedAt: true,
          relatedProductId: true,
        },
      }),
      prisma.product.findMany({
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          slug: true,
          name: true,
          brand: true,
          offers: {
            where: { source: { enabled: true } },
            include: { source: true },
          },
        },
      }),
      prisma.apiRelay.findFirst({
        where: { enabled: true },
        orderBy: [{ isFeatured: "desc" }, { rechargeRateCny: "asc" }],
        select: { id: true, name: true, gptRatio: true, claudeRatio: true },
      }),
    ]);

    const productStats: Record<
      string,
      { slug: string; name: string; brand: string; lowestPrice: number | null; inStockCount: number; shopCount: number }
    > = {};
    const sidebarProducts: Array<{
      id: string;
      slug: string;
      name: string;
      brand: string;
      lowestPrice: number;
      shopCount: number;
    }> = [];

    for (const p of products) {
      const s = rankProductOffers(p.offers);
      const escrow = s.validInStock.filter((o) => classifyShopPlatform(o.source).isEscrow);
      const low = escrow[0]?.priceCny ?? s.lowestPrice;
      const shopCount = new Set((escrow.length ? escrow : s.validInStock).map((o) => o.source.id)).size;
      productStats[p.id] = {
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        lowestPrice: low,
        inStockCount: s.inStockCount,
        shopCount,
      };
      if (low !== null && shopCount > 0) {
        sidebarProducts.push({
          id: p.id,
          slug: p.slug,
          name: p.name,
          brand: p.brand,
          lowestPrice: low,
          shopCount,
        });
      }
    }

    sidebarProducts.sort((a, b) => b.shopCount - a.shopCount);

    const categories = Array.from(new Set(articles.map((a) => a.category)));
    return { articles, productStats, sidebarProducts: sidebarProducts.slice(0, 6), categories, featuredRelay };
  });
}

export default async function GuidesListPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; cat?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const activeCat = (sp.cat || "ALL").trim();
  const q = (sp.q || "").trim().toLowerCase();

  const { articles, productStats, sidebarProducts, categories, featuredRelay } = await getGuidesData();

  const filtered = articles.filter((a) => {
    if (activeCat !== "ALL" && a.category !== activeCat) return false;
    if (
      q &&
      !a.title.toLowerCase().includes(q) &&
      !a.summary.toLowerCase().includes(q) &&
      !a.category.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const rawPage = Number.parseInt(sp.page || "1", 10);
  const currentPage = Number.isFinite(rawPage) ? Math.min(Math.max(1, rawPage), totalPages) : 1;
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageArticles = filtered.slice(start, start + PAGE_SIZE);

  const buildHref = (pageNum: number, catVal = activeCat) => {
    const params = new URLSearchParams();
    if (catVal && catVal !== "ALL") params.set("cat", catVal);
    if (q) params.set("q", q);
    if (pageNum > 1) params.set("page", String(pageNum));
    const qs = params.toString();
    return qs ? `/guides?${qs}` : "/guides";
  };

  return (
    <div className="mx-auto max-w-[1280px] px-3 sm:px-5 py-4 sm:py-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_310px] gap-5 items-start">
        {/* Main Editorial Feed */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 px-4 sm:px-5 py-4">
            <div>
              <h1 className="text-base sm:text-lg font-extrabold text-slate-950">
                AI 综合资讯、每日底价日报与避坑指南
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                自动聚合最新 AI 动态与买前避坑评测，每篇实时联动对应订阅全网担保底价
              </p>
            </div>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700 tnum">
              共 {totalCount} 篇 · {currentPage}/{totalPages} 页
            </span>
          </div>

          {/* Category Filter + Search Bar */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 border-b border-slate-200 bg-slate-50 px-3.5 sm:px-5 py-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0 no-scrollbar">
              <Link
                href={buildHref(1, "ALL")}
                className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  activeCat === "ALL"
                    ? "border-slate-950 bg-slate-950 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                全部资讯 ({articles.length})
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat}
                  href={buildHref(1, cat)}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    activeCat === cat
                      ? "border-slate-950 bg-slate-950 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {cat}
                </Link>
              ))}
            </div>

            <form action="/guides" method="GET" className="flex items-center gap-1.5">
              {activeCat !== "ALL" && <input type="hidden" name="cat" value={activeCat} />}
              <div className="relative flex-1 sm:w-44">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  name="q"
                  defaultValue={sp.q || ""}
                  placeholder="搜资讯关键词..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
              >
                搜
              </button>
            </form>
          </div>

          {/* Article Cards */}
          <div className="space-y-3 p-3.5 sm:p-5">
            {pageArticles.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">未找到匹配的 AI 资讯</div>
            ) : (
              pageArticles.map((art) => {
                const linked = art.relatedProductId ? productStats[art.relatedProductId] ?? null : null;
                return (
                  <article
                    key={art.id}
                    className="flex flex-col sm:flex-row justify-between gap-3.5 rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-400 hover:shadow-xs transition"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 text-[11px]">
                        <span
                          className={`rounded-full border px-2 py-0 font-bold ${
                            art.category === "每日行情日报"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-blue-200 bg-blue-50 text-blue-700"
                          }`}
                        >
                          {art.category}
                        </span>
                        <span className="font-mono text-slate-400">
                          {new Date(art.publishedAt).toISOString().slice(0, 10)}
                        </span>
                      </div>
                      <Link href={`/guides/${art.slug}`} className="block group">
                        <h2 className="text-[15px] font-extrabold text-slate-950 group-hover:text-blue-700 transition leading-snug">
                          {art.title}
                        </h2>
                      </Link>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {art.summary}
                      </p>
                      <div className="pt-0.5">
                        <Link
                          href={`/guides/${art.slug}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
                        >
                          <BookOpen className="h-3.5 w-3.5" /> 阅读全文 <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>

                    {linked && (
                      <Link
                        href={`/products/${linked.slug}`}
                        className="sm:w-44 shrink-0 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 flex sm:flex-col items-center sm:items-stretch justify-between gap-2 hover:border-emerald-400 transition"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 text-[10.5px] font-bold text-emerald-700">
                            <TrendingDown className="h-3 w-3 shrink-0" /> 关联底价
                          </div>
                          <div className="mt-0.5 truncate text-xs font-extrabold text-slate-900">
                            {linked.brand}
                          </div>
                        </div>
                        <div className="text-right sm:text-left sm:border-t sm:border-emerald-200/70 sm:pt-2">
                          <div className="text-base font-extrabold text-emerald-600 tnum">
                            {linked.lowestPrice ? `¥${linked.lowestPrice.toFixed(1)} 起` : "查行情"}
                          </div>
                          <div className="text-[10.5px] font-semibold text-emerald-700 tnum">
                            {linked.shopCount} 家担保 →
                          </div>
                        </div>
                      </Link>
                    )}
                  </article>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              className="flex flex-wrap items-center justify-center gap-1.5 border-t border-slate-200 px-4 py-4"
              aria-label="指南分页"
            >
              {currentPage > 1 ? (
                <Link
                  href={buildHref(currentPage - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-400 hover:text-blue-700"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> 上一页
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-300">
                  <ChevronLeft className="h-3.5 w-3.5" /> 上一页
                </span>
              )}

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={buildHref(p)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold tnum transition ${
                    p === currentPage
                      ? "bg-slate-950 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-blue-400 hover:text-blue-700"
                  }`}
                >
                  {p}
                </Link>
              ))}

              {currentPage < totalPages ? (
                <Link
                  href={buildHref(currentPage + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-400 hover:text-blue-700"
                >
                  下一页 <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-300">
                  下一页 <ChevronRight className="h-3.5 w-3.5" />
                </span>
              )}
            </nav>
          )}
        </div>

        {/* Sticky Commercial Right Sidebar (pb-16 prevents floating contact pill occlusion!) */}
        <aside className="space-y-3.5 lg:sticky lg:top-[76px] lg:pb-16">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <strong className="text-sm text-slate-950">热门订阅实时底价</strong>
              <Link
                href="/"
                className="rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
              >
                全榜
              </Link>
            </div>
            <div className="space-y-2">
              {sidebarProducts.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 hover:border-blue-400 hover:bg-white transition"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900">{p.name}</div>
                    <div className="text-[10.5px] text-slate-500 tnum">{p.shopCount} 家担保现货</div>
                  </div>
                  <span className="shrink-0 text-sm font-extrabold text-emerald-600 tnum">
                    ¥{p.lowestPrice.toFixed(1)}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-blue-200 bg-gradient-to-b from-blue-50/70 to-white p-4 shadow-2xs space-y-2.5">
            <span className="inline-block rounded-full border border-blue-200 bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-blue-700">
              开发者省钱推荐
            </span>
            <div className="text-sm font-extrabold text-slate-950">
              TTKey 企业中转 · GPT {featuredRelay?.gptRatio ?? 0.15}x
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              1元=1刀，Claude 高缓存 {featuredRelay?.claudeRatio ?? 0.3}x，高频写代码比买月卡再省 60%+。
            </p>
            <div className="flex items-center gap-2 pt-0.5">
              <a
                href={featuredRelay ? `/go/relay/${featuredRelay.id}?from=guides_sidebar` : "https://ttkey.si"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 rounded-lg bg-blue-700 py-1.5 text-center text-xs font-bold text-white hover:bg-blue-800"
              >
                直达 TTKey
              </a>
              <Link
                href="/vcards"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                ZovoCard
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
