import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, TrendingDown } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { rankProductOffers } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "综合 AI 资讯、模型成本横评与订阅避坑指南",
  description:
    "最新 AI 模型订阅横评、全球低价区（土耳其/尼日利亚）官方汇率对照表，以及第三方卡网协议号与正规代充避坑指南。",
};

export const dynamic = "force-dynamic";

export default async function GuidesListPage() {
  const articles = await prisma.article.findMany({
    orderBy: { publishedAt: "desc" },
    include: {
      relatedProduct: {
        include: {
          offers: { include: { source: true } },
        },
      },
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-8">
      <div className="space-y-2">
        <span className="rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-semibold text-blue-700">
          AI 综合资讯 × 实时比价联动
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          AI 订阅避坑指南、海外最新快讯与模型成本横评
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl">
          自动聚合最新 AI 模型动态与买前避坑评测，每篇指南均实时挂载站内对应订阅的全网现货最低价。
        </p>
      </div>

      <div className="space-y-4">
        {articles.map((art) => {
          const stats = art.relatedProduct
            ? rankProductOffers(art.relatedProduct.offers)
            : null;

          return (
            <div
              key={art.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs hover:border-blue-400 transition flex flex-col sm:flex-row justify-between gap-6"
            >
              <div className="space-y-2.5 flex-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 font-semibold text-blue-700">
                    {art.category}
                  </span>
                  <span className="text-slate-400">
                    {new Date(art.publishedAt).toISOString().slice(0, 10)}
                  </span>
                </div>
                <Link href={`/guides/${art.slug}`} className="block group">
                  <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition">
                    {art.title}
                  </h2>
                </Link>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {art.summary}
                </p>
                <div className="pt-1">
                  <Link
                    href={`/guides/${art.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    <BookOpen className="h-3.5 w-3.5" /> 阅读完整内容 <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {art.relatedProduct && stats && (
                <Link
                  href={`/products/${art.relatedProduct.slug}`}
                  className="sm:w-60 shrink-0 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 flex flex-col justify-between hover:border-emerald-400 transition"
                >
                  <div>
                    <div className="flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                      <TrendingDown className="h-3.5 w-3.5" /> 关联实时底价
                    </div>
                    <div className="mt-1 text-xs font-bold text-slate-800 line-clamp-1">
                      {art.relatedProduct.name}
                    </div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-emerald-200/70 flex items-baseline justify-between">
                    <span className="text-lg font-extrabold text-emerald-600">
                      {stats.lowestPrice ? `¥${stats.lowestPrice.toFixed(2)} 起` : "查看行情"}
                    </span>
                    <span className="text-[11px] font-medium text-emerald-700">
                      {stats.inStockCount} 家现货 →
                    </span>
                  </div>
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
