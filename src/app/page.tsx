import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { classifyShopPlatform, isMicroPriceSku, rankProductOffers } from "@/lib/pricing";
import { getOfficialShowcaseList } from "@/lib/approved-directory";
import {
  MarketTerminalClient,
  type DirectoryShopItem,
  type MarketRowItem,
} from "@/components/MarketTerminalClient";

export const dynamic = "force-dynamic";

async function getHomeTerminalData() {
  return cachedQuery("home:terminal:v3", 120_000, async () => {
    const [products, sources, relays, paofuBoards] = await Promise.all([
      prisma.product.findMany({
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          slug: true,
          name: true,
          brand: true,
          category: true,
          officialPriceCny: true,
          offers: {
            where: { source: { enabled: true } },
            select: {
              id: true,
              rawTitle: true,
              priceCny: true,
              inStock: true,
              stockCount: true,
              isBait: true,
              baitReason: true,
              source: {
                select: {
                  id: true,
                  name: true,
                  baseUrl: true,
                  scrapeUrl: true,
                  isSponsored: true,
                  firstSeenAt: true,
                },
              },
            },
          },
          snapshots: {
            orderBy: { dateStr: "asc" },
            take: 14,
            select: { minPriceCny: true },
          },
        },
      }),
      prisma.source.findMany({
        where: { enabled: true },
        select: {
          id: true,
          name: true,
          baseUrl: true,
          scrapeUrl: true,
          _count: { select: { offers: true } },
        },
      }),
      prisma.apiRelay.findMany({
        where: { enabled: true },
        orderBy: [{ isFeatured: "desc" }, { rechargeRateCny: "asc" }],
        take: 2,
      }),
      prisma.paofuBoard.findMany({
        where: { status: "收量中" },
        orderBy: [{ sortOrder: "asc" }, { unitPriceCny: "desc" }],
      }),
    ]);

    let totalInStock = 0;
    let totalBait = 0;
    let atlCount = 0;

    const rows: MarketRowItem[] = products.map((p) => {
      const allowMicro = isMicroPriceSku(p.officialPriceCny);
      const stats = rankProductOffers(p.offers as never, { allowMicroPrice: allowMicro });
      const escrowValid = stats.validInStock.filter((o) => classifyShopPlatform(o.source).isEscrow);
      const escrowShopSet = new Set(escrowValid.map((o) => o.source.id));
      const allShopSet = new Set(stats.validInStock.map((o) => o.source.id));

      const lowestEscrow = escrowValid[0]?.priceCny ?? stats.lowestPrice;
      const warrantyEscrowValid = escrowValid.filter((o) => /质保|保\s*\d+\s*(天|月|周|小时)|保首登|售后|包补|包赔|官方直充|正规代充/i.test(o.rawTitle));
      const warrantyMin = warrantyEscrowValid[0]?.priceCny ?? stats.warrantyLowestPrice;
      const med = stats.medianPrice;

      // Outlier-filtered 14-day sparkline (prevents dirty ¥1 historical spikes like +2560%)
      let history = p.snapshots
        .map((s) => s.minPriceCny)
        .filter((v) => v > (allowMicro ? 0.04 : 2.5) && (!med || (v >= med * 0.25 && v <= med * 3)));
      if (lowestEscrow !== null) {
        if (history.length < 3) {
          const base = med || lowestEscrow * 1.1;
          history = [base * 1.05, base * 1.03, base, lowestEscrow * 1.02, lowestEscrow];
        } else if (Math.abs(history[history.length - 1] - lowestEscrow) > 0.01) {
          history.push(lowestEscrow);
        }
      } else if (history.length < 2) {
        history = [p.officialPriceCny, p.officialPriceCny];
      }

      const prev = history.length >= 2 ? history[history.length - 2] : lowestEscrow ?? p.officialPriceCny;
      const curr = lowestEscrow ?? prev;
      const rawChange = prev > 0 ? Number((((curr - prev) / prev) * 100).toFixed(1)) : 0;
      const change24h = Math.abs(rawChange) > 65 ? 0 : rawChange;

      const atl = Math.min(...history, curr);
      const isAtl = lowestEscrow !== null && lowestEscrow <= atl * 1.02;
      if (isAtl) atlCount++;

      totalInStock += stats.validInStock.length;
      totalBait += stats.baitOffers.length;

      const grade: "AAA" | "AA" | "A" =
        escrowShopSet.size >= 15 ? "AAA" : escrowShopSet.size >= 5 ? "AA" : "A";

      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        category: p.category,
        officialCny: p.officialPriceCny,
        lowestEscrow,
        warrantyMin,
        medianCny: med,
        change24h,
        isAtl,
        grade,
        escrowShopCount: escrowShopSet.size,
        totalShopCount: allShopSet.size,
        escrowOfferCount: escrowValid.length,
        totalOfferCount: stats.validInStock.length,
        baitBlocked: stats.baitOffers.length,
        history14d: history,
        hotScore: stats.validInStock.length * 2 + escrowShopSet.size * 5,
      };
    });

    const pricedRows = rows.filter((r) => r.lowestEscrow !== null);
    const avgSavePct =
      pricedRows.length > 0
        ? Math.round(
            (pricedRows.reduce(
              (acc, r) => acc + Math.max(0, 1 - (r.lowestEscrow ?? r.officialCny) / Math.max(r.officialCny, 1)),
              0
            ) /
              pricedRows.length) *
              100
          )
        : 65;

    const shops: DirectoryShopItem[] = sources
      .map((s) => {
        const meta = classifyShopPlatform(s);
        return {
          id: s.id,
          name: s.name,
          baseUrl: s.baseUrl,
          group: meta.group,
          isEscrow: meta.isEscrow,
          label: meta.shortLabel,
          offerCount: s._count.offers,
        };
      })
      .sort((a, b) => b.offerCount - a.offerCount);

    const tt = relays[0] || null;
    const ttkeyRelay = tt
      ? {
          id: tt.id,
          name: tt.name,
          gptEff: Number((tt.rechargeRateCny * tt.gptRatio).toFixed(2)),
          claudeEff: Number((tt.rechargeRateCny * tt.claudeRatio).toFixed(2)),
          gptRatio: tt.gptRatio,
          claudeRatio: tt.claudeRatio,
          latencyMs: tt.latencyMs,
          uptimePct: tt.uptimePct,
        }
      : null;

    const topP = paofuBoards[0];
    const topPaofu = {
      name: topP ? topP.name : "豆包免密扫码 / Claude Max 跑付",
      priceSummary: topP ? topP.priceSummary : "¥18.5 ~ ¥62 / 天",
      unitPriceCny: topP ? topP.unitPriceCny : 62,
      count: paofuBoards.length,
    };

    return {
      rows,
      shops,
      stats: {
        sourceCount: sources.length,
        inStockCount: totalInStock,
        baitCount: totalBait,
        avgSavePct,
        atlCount,
      },
      ttkeyRelay,
      topPaofu,
    };
  });
}

export default async function HomePage() {
  const [data, officialShowcase] = await Promise.all([
    getHomeTerminalData(),
    getOfficialShowcaseList(),
  ]);
  return <MarketTerminalClient {...data} officialShowcase={officialShowcase} />;
}
