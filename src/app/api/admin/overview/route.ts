import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const since7d = new Date(Date.now() - 7 * 86400_000);
  const in7d = new Date(Date.now() + 7 * 86400_000);

  const [
    sources,
    totalOffers,
    inStockOffers,
    products,
    relays,
    submissions,
    articleCount,
    clicksToday,
    clicks7dByKind,
    topTargets7d,
    topOffersAllTime,
  ] = await Promise.all([
    prisma.source.findMany({
      select: {
        id: true,
        name: true,
        enabled: true,
        lastStatus: true,
        lastError: true,
        _count: { select: { offers: true } },
      },
    }),
    prisma.offer.count(),
    prisma.offer.count({ where: { inStock: true, isBait: false } }),
    prisma.product.findMany({
      select: { id: true, slug: true, name: true, brand: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.apiRelay.findMany({
      where: { enabled: true },
      select: { id: true, name: true, onlineStatus: true, latencyMs: true, clickCount: true, isFeatured: true },
      orderBy: [{ clickCount: "desc" }],
    }),
    prisma.submission.findMany({
      select: { id: true, shopName: true, status: true, isPinned: true, expiresAt: true },
    }),
    prisma.article.count(),
    prisma.outboundClick.count({ where: { createdAt: { gte: startOfToday } } }).catch(() => 0),
    prisma.outboundClick
      .groupBy({
        by: ["kind"],
        where: { createdAt: { gte: since7d } },
        _count: { id: true },
      })
      .catch(() => []),
    prisma.outboundClick
      .groupBy({
        by: ["kind", "targetId", "targetName"],
        where: { createdAt: { gte: since7d } },
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 12,
      })
      .catch(() => []),
    prisma.offer.groupBy({
      by: ["productId"],
      where: { productId: { not: null } },
      _sum: { clickCount: true },
      _count: { id: true },
    }),
  ]);

  const enabledSources = sources.filter((s) => s.enabled);
  const failedSources = enabledSources.filter((s) => s.lastStatus === "error");
  const zeroOfferSources = enabledSources.filter((s) => s._count.offers === 0);
  const offlineRelays = relays.filter((r) => r.onlineStatus !== "online");
  const pendingSubmissions = submissions.filter((s) => s.status === "pending");
  const approvedSubmissions = submissions.filter((s) => s.status === "approved");
  const expiringSubmissions = approvedSubmissions.filter(
    (s) => s.expiresAt && new Date(s.expiresAt) <= in7d
  );

  const kindMap: Record<string, number> = { vcard: 0, relay: 0, official_shop: 0, offer: 0 };
  for (const row of clicks7dByKind) {
    kindMap[row.kind] = row._count.id;
  }
  const clicks7dTotal = Object.values(kindMap).reduce((a, b) => a + b, 0);

  const prodMap = new Map(products.map((p) => [p.id, p]));
  const topProducts = topOffersAllTime
    .map((g) => {
      const p = g.productId ? prodMap.get(g.productId) : null;
      if (!p) return null;
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        clicks: g._sum.clickCount || 0,
        offers: g._count.id,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => b.clicks - a.clicks || b.offers - a.offers)
    .slice(0, 8);

  let dbSizeMb = 0;
  try {
    const stat = fs.statSync("/app/data/airadar.db");
    dbSizeMb = Number((stat.size / (1024 * 1024)).toFixed(2));
  } catch {
    dbSizeMb = 0;
  }
  const rssMb = Number((process.memoryUsage().rss / (1024 * 1024)).toFixed(1));

  return NextResponse.json({
    kpis: {
      enabledSources: enabledSources.length,
      failedSources: failedSources.length,
      zeroOfferSources: zeroOfferSources.length,
      totalOffers,
      inStockOffers,
      skuCount: products.length,
      enabledRelays: relays.length,
      offlineRelays: offlineRelays.length,
      pendingSubmissions: pendingSubmissions.length,
      approvedSubmissions: approvedSubmissions.length,
      expiringSubmissions: expiringSubmissions.length,
      articleCount,
      clicksToday,
      clicks7dTotal,
      funnel7d: kindMap,
      relayAllTimeClicks: relays.reduce((s, r) => s + r.clickCount, 0),
    },
    alerts: {
      failedSourceSamples: failedSources.slice(0, 5).map((s) => ({ id: s.id, name: s.name, error: s.lastError })),
      offlineRelays: offlineRelays.map((r) => ({ id: r.id, name: r.name })),
      expiringSubmissions: expiringSubmissions.map((s) => ({
        id: s.id,
        shopName: s.shopName,
        expiresAt: s.expiresAt ? new Date(s.expiresAt).toISOString().slice(0, 10) : null,
      })),
    },
    topProducts,
    topTargets7d: topTargets7d.map((t) => ({
      kind: t.kind,
      targetId: t.targetId,
      targetName: t.targetName,
      clicks: t._count.id,
    })),
    topRelaysAllTime: relays.slice(0, 6),
    runtime: {
      dbSizeMb,
      rssMb,
      uptimeHours: Number((process.uptime() / 3600).toFixed(1)),
    },
  });
}
