import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Cpu,
  ExternalLink,
  Filter,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  classifyShopPlatform,
  formatRelativeTime,
  rankProductOffers,
} from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const activeBrand = sp.brand || "ALL";
  const query = (sp.q || "").trim().toLowerCase();

  const [products, sourcesCount, articles, paofuBoards, relays, setting] = await Promise.all([
    prisma.product.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        offers: {
          where: { source: { enabled: true } },
          include: { source: true },
        },
      },
    }),
    prisma.source.count({ where: { enabled: true } }),
    prisma.article.findMany({
      orderBy: { publishedAt: "desc" },
      take: 4,
      include: { relatedProduct: true },
    }),
    prisma.paofuBoard.findMany({
      where: { status: "收量中" },
      orderBy: [{ sortOrder: "asc" }, { unitPriceCny: "desc" }],
      take: 4,
    }),
    prisma.apiRelay.findMany({
      where: { enabled: true },
      orderBy: [{ isFeatured: "desc" }, { rechargeRateCny: "asc" }],
      take: 4,
    }),
    prisma.siteSetting.findUnique({ where: { id: "default" } }).catch(() => null),
  ]);

  // 每个商品仅计算一次防作弊排序，避免重复分配大型数组导致 GC 压力
  const allRankedProducts = products.map((p) => ({
    product: p,
    stats: rankProductOffers(p.offers),
  }));

  const enrichedProducts = allRankedProducts.filter(({ product }) => {
    if (activeBrand !== "ALL" && product.brand.toLowerCase() !== activeBrand.toLowerCase()) {
      return false;
    }
    if (
      query &&
      !product.name.toLowerCase().includes(query) &&
      !product.brand.toLowerCase().includes(query) &&
      !product.summary.toLowerCase().includes(query)
    ) {
      return false;
    }
    return true;
  });

  const totalValidOffers = allRankedProducts.reduce(
    (acc, item) => acc + item.stats.inStockCount,
    0
  );
  const totalInterceptedBait = allRankedProducts.reduce(
    (acc, item) => acc + item.stats.baitOffers.length,
    0
  );

  const liveFeedOffers = enrichedProducts
    .flatMap(({ product, stats }) => {
      const escrowOnly = stats.validInStock.filter(
        (o) => classifyShopPlatform(o.source).isEscrow
      );
      const picked = escrowOnly.length > 0 ? escrowOnly : stats.validInStock;
      return picked.slice(0, 2).map((o) => ({
        offer: o,
        product,
        platformMeta: classifyShopPlatform(o.source),
      }));
    })
    .slice(0, 10);

  const brands = [
    "ALL",
    "Gemini",
    "Claude",
    "ChatGPT",
    "Cursor",
    "Grok",
    "Perplexity",
    "Midjourney",
    "Copilot",
    "Windsurf",
  ];

  return (
    <div className="mx-auto max-w-6xl px-3.5 sm:px-4 py-5 sm:py-8 space-y-9 sm:space-y-12">
      {/* 清爽明亮 Hero 看板区（左侧搜索比价 + 右侧首屏直显官方微信群二维码） */}
      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-blue-50/40 to-emerald-50/40 p-4 sm:p-10 shadow-xs">
        <div className="grid gap-5 lg:gap-8 lg:grid-cols-[1fr_210px] lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs mb-3.5">
              <span className="inline-flex items-start sm:items-center gap-1.5 rounded-2xl sm:rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1.5 sm:py-1 font-semibold text-emerald-700 leading-snug">
                <span className="mt-1 sm:mt-0 h-2 w-2 shrink-0 rounded-full bg-emerald-500 animate-pulse" />
                <span>
                  实时监测 {sourcesCount} 家收录卡网 · {totalValidOffers} 条有货真报价 ·{" "}
                  {paofuBoards.length}+ 家跑付台 · 已拦截 {totalInterceptedBait} 条 ¥1 钓鱼单
                </span>
              </span>
            </div>

            <h1 className="text-xl sm:text-4xl font-extrabold tracking-tight text-slate-900 max-w-3xl leading-snug sm:leading-tight">
              全网 AI 订阅比价 · API 中转测速 · 闲置额度跑付终端
            </h1>
            <p className="mt-2.5 sm:mt-3 max-w-2xl text-xs sm:text-base text-slate-600 leading-relaxed">
              买前查全网多卡网现货底价与全球官方低价区基准，自动剔除「¥1 补差价/教程」引流噪音；用不完的 Claude Max / Gemini Ultra 闲置额度一键对比最高价跑付台随时回血。
            </p>

            {/* 搜索 + 品牌快筛 */}
            <div className="mt-4 sm:mt-6">
              <form action="/" method="GET" className="flex gap-2">
                {activeBrand !== "ALL" && (
                  <input type="hidden" name="brand" value={activeBrand} />
                )}
                <input
                  type="text"
                  name="q"
                  defaultValue={sp.q || ""}
                  placeholder="搜 Gemini Pro、Claude Max、反重力..."
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 sm:px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none shadow-2xs"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-blue-600 px-4 sm:px-6 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-blue-700 transition shadow-xs"
                >
                  查底价
                </button>
              </form>
            </div>

            {/* 手机端横向单行顺滑滑动，桌面端自动折行 */}
            <div className="mt-3.5 sm:mt-4 -mx-1 px-1 flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap">
              <span className="inline-flex shrink-0 items-center gap-1 text-xs text-slate-500 mr-0.5 font-medium">
                <Filter className="h-3.5 w-3.5" /> 直查：
              </span>
              {brands.map((b) => {
                const selected = activeBrand.toLowerCase() === b.toLowerCase();
                return (
                  <Link
                    key={b}
                    href={b === "ALL" ? "/" : `/?brand=${b}`}
                    className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      selected
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {b === "ALL" ? "全部热门" : b}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* 手机端紧凑横排长按扫码条，桌面端竖排二维码卡 */}
          <div className="flex flex-row lg:flex-col items-center gap-3.5 lg:gap-0 rounded-2xl border border-emerald-200 bg-white p-3 sm:p-3.5 shadow-sm text-left lg:text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={setting?.wechatQrUrl || "/wechat-group-qr.jpg"}
              alt="查AI价官方微信交流群二维码"
              className="h-22 w-22 sm:h-28 sm:w-28 lg:mt-2.5 lg:h-40 lg:w-40 shrink-0 rounded-xl object-contain border border-slate-100 bg-white p-1"
            />
            <div className="min-w-0 flex-1 lg:mt-2">
              <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-emerald-700">
                官方比价 · 跑付微信群
              </span>
              <div className="mt-1.5 text-xs sm:text-sm lg:text-xs font-extrabold text-slate-900">
                <span className="lg:hidden">长按识别二维码进实时行情群</span>
                <span className="hidden lg:inline">微信扫码进实时行情群</span>
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                客服微信:{" "}
                <span className="font-semibold text-emerald-700">
                  {setting?.wechatId || "Chuanxi0099"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 核心标准品实时底价矩阵 */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-emerald-600" />
              主流 AI 会员全网有货底价雷达
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              点击任意卡片进入单品渠道比价表、14 天价格曲线与交付方式风险核验
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {enrichedProducts.map(({ product, stats }) => {
            const escrowInStock = stats.validInStock.filter(
              (o) => classifyShopPlatform(o.source).isEscrow
            );
            const displayLowest = escrowInStock[0]?.priceCny ?? stats.lowestPrice;
            const discountPct =
              displayLowest && product.officialPriceCny > displayLowest
                ? Math.round((1 - displayLowest / product.officialPriceCny) * 100)
                : null;

            return (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-blue-400 hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                      {product.brand}
                    </span>
                    <span className="text-xs font-medium text-slate-500">{product.category}</span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-blue-600 transition">
                    {product.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-500 leading-relaxed">
                    {product.summary}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-xs text-slate-400 block">
                        {escrowInStock.length > 0 ? "🛡️ 担保店有货最低" : "当前有货最低价"}
                      </span>
                      {displayLowest !== null ? (
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-extrabold text-emerald-600">
                            ¥{displayLowest.toFixed(2)}
                          </span>
                          <span className="text-xs text-slate-500">起</span>
                        </div>
                      ) : (
                        <span className="text-sm font-semibold text-slate-400">暂时缺货</span>
                      )}
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-slate-400 block">
                        官方基准 ¥{product.officialPriceCny.toFixed(0)}
                      </span>
                      {discountPct !== null && (
                        <span className="inline-block mt-0.5 rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          最高省 {discountPct}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                    <span>
                      🛡️ {escrowInStock.length} 家担保店有货 · 中位价{" "}
                      {stats.medianPrice ? `¥${stats.medianPrice.toFixed(0)}` : "-"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-blue-600 font-semibold group-hover:translate-x-0.5 transition">
                      担保比价 <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* API 中转站实时探活与倍率精选板块 */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Cpu className="h-5 w-5 text-blue-600" />
              AI API 中转站实时探活与倍率比价榜
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              每 20 分钟自动心跳测速 · 统一按「充值汇率 × 模型倍率」换算真实人民币成本（适配 Claude Code / Cursor）
            </p>
          </div>
          <Link
            href="/relays"
            className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
          >
            查看全部 API 中转站 ({relays.length}+) <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {relays.map((r) => {
            const effCost = (r.rechargeRateCny * r.claudeRatio).toFixed(2);
            return (
              <Link
                key={r.id}
                href="/relays"
                className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-blue-400 hover:shadow-md transition flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-semibold text-emerald-700">
                      ● {r.latencyMs}ms · {r.uptimePct}%
                    </span>
                    {r.isFeatured && (
                      <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        严选
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-slate-900 group-hover:text-blue-600 transition line-clamp-1">
                    {r.name}
                  </div>
                  <div className="text-sm font-extrabold text-emerald-600">
                    折合 ¥{effCost} <span className="text-xs font-normal text-slate-500">/ 官价$1</span>
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
                  <div className="truncate">模型：{r.modelsSupported}</div>
                  <div className="truncate text-slate-600">{r.channelSource}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 跑付收量高价快览板块 */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Coins className="h-5 w-5 text-amber-500" />
              闲置额度跑付收量高价榜（24H 随时结算回血）
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              手里有闲置 Claude Max / Gemini Ultra / ChatGPT Pro 额度？核对今日各号台每刀人民币回收单价
            </p>
          </div>
          <Link
            href="/paofu"
            className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
          >
            进入跑付大厅 ({paofuBoards.length}+ 号台) <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {paofuBoards.map((b) => (
            <Link
              key={b.id}
              href="/paofu"
              className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-blue-400 hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 font-bold text-slate-700">
                    {b.platform}
                  </span>
                  <span className="font-semibold text-emerald-600">● {b.status}</span>
                </div>
                <div className="font-bold text-slate-900 group-hover:text-blue-600 transition">
                  {b.name}
                </div>
                <div className="text-sm font-extrabold text-emerald-600">{b.priceSummary}</div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
                <div className="truncate">套餐：{b.plans}</div>
                <div className="truncate text-slate-600 font-medium">对接：{b.contact}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 全网精选现货实时快览表 */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-blue-600" />
              全网低价现货实时快照（已过滤缺货与引流单）
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              免注册全开放直达原站核验 · 内置后台定时巡检自动更新库存与价格
            </p>
          </div>
        </div>

        {/* 手机端原生竖排快照卡片（免左右横滑） */}
        <div className="md:hidden space-y-2.5">
          {liveFeedOffers.map(({ offer, product, platformMeta }) => (
            <div
              key={offer.id}
              className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/products/${product.slug}`}
                    className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-bold text-blue-700"
                  >
                    {product.brand} · {product.category}
                  </Link>
                  <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    {platformMeta.badge}
                  </span>
                </div>
                <span className="text-base font-extrabold text-emerald-600">
                  ¥{offer.priceCny.toFixed(2)}
                </span>
              </div>
              <div className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                {offer.rawTitle}
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[11px]">
                <div className="min-w-0 truncate text-slate-600">
                  <span className="font-semibold text-slate-800">{offer.source.name}</span> ·{" "}
                  <span className="text-emerald-700 font-medium">
                    {offer.stockCount !== null ? `现货 ${offer.stockCount}` : offer.deliveryType}
                  </span>
                </div>
                <a
                  href={`/go/${offer.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 font-bold text-white"
                >
                  去核验 <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* 桌面端完整宽表格 */}
        <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">归属标准品</th>
                <th className="px-4 py-3">渠道原始商品名与特性</th>
                <th className="px-4 py-3">来源店铺 & 客服</th>
                <th className="px-4 py-3">库存状态</th>
                <th className="px-4 py-3">到手价</th>
                <th className="px-4 py-3">刷新</th>
                <th className="px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {liveFeedOffers.map(({ offer, product, platformMeta }) => (
                <tr key={offer.id} className="hover:bg-slate-50/80 transition">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link
                      href={`/products/${product.slug}`}
                      className="font-semibold text-blue-600 hover:underline text-xs"
                    >
                      {product.brand} · {product.category}
                    </Link>
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <div className="font-medium text-slate-900 line-clamp-1 text-xs sm:text-sm">
                      {offer.rawTitle}
                    </div>
                    {offer.riskNote && (
                      <div className="text-[11px] text-amber-700 mt-0.5 line-clamp-1">
                        提示：{offer.riskNote}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-800 font-semibold">{offer.source.name}</span>
                      <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        {platformMeta.shortLabel}
                      </span>
                    </div>
                    {offer.source.merchantContact && (
                      <div className="text-[11px] text-slate-500">
                        {offer.source.merchantContact}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      {offer.stockCount !== null ? `现货 ${offer.stockCount}` : offer.deliveryType}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-extrabold text-emerald-600">
                    ¥{offer.priceCny.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-400">
                    {formatRelativeTime(offer.updatedAt)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <a
                      href={`/go/${offer.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-blue-600 hover:bg-blue-600 hover:text-white transition"
                    >
                      前往核验 <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 综合 AI 资讯 & 选品避坑指南板块 */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-600" />
              综合 AI 资讯与买前避坑指南
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              自动聚合海外 AI 最新动态与避坑评测，每篇文章均自动挂载站内实时最低价卡片
            </p>
          </div>
          <Link
            href="/guides"
            className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
          >
            查看全部资讯与指南 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {articles.map((art) => (
            <Link
              key={art.id}
              href={`/guides/${art.slug}`}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-blue-400 hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-blue-700 font-semibold">
                    {art.category}
                  </span>
                  {art.relatedProduct && (
                    <span className="text-slate-400">
                      关联行情：{art.relatedProduct.brand}
                    </span>
                  )}
                </div>
                <h3 className="mt-2.5 text-base font-bold text-slate-900 group-hover:text-blue-600 transition">
                  {art.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                  {art.summary}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                <span className="inline-flex items-center gap-1 text-blue-600 font-medium">
                  <BookOpen className="h-3.5 w-3.5" /> 阅读全文与实时底价
                </span>
                <span>{new Date(art.publishedAt).toISOString().slice(0, 10)}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
