import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { classifyShopPlatform } from "@/lib/pricing";
import {
  ShopsDirectoryClient,
  type PublicDirectoryPaofu,
  type PublicDirectoryRelay,
  type PublicDirectoryShop,
  type PublicSubmissionRecord,
} from "@/components/ShopsDirectoryClient";

export const metadata: Metadata = {
  title: "全网已收录 AI 担保卡网目录与商家投稿审核公示 (238+ 家)",
  description:
    "查AI价官方公开渠道名录：完整展示 238+ 家 16688 与链动系担保店铺、16+ 家实时探活 API 中转站、跑付收量号台与最新社区投稿审核进度。",
  alternates: { canonical: "/shops" },
};

export const dynamic = "force-dynamic";

function maskContact(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return "站内审核可见";
  return s
    .replace(/([A-Za-z0-9._%+-]{2})[A-Za-z0-9._%+-]*(@[A-Za-z0-9.-]+)/g, "$1***$2")
    .replace(/(\d{3})\d{3,}(\d{2})/g, "$1****$2")
    .slice(0, 42);
}

function safeDomain(url: string): string {
  try {
    const u = new URL(url);
    return `${u.hostname}${u.pathname === "/" ? "" : u.pathname.slice(0, 28)}`;
  } catch {
    return (url || "未填写").slice(0, 40);
  }
}

export default async function ShopsDirectoryPage() {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");

  const data = await cachedQuery("directory:shops:v1", 90_000, async () => {
    const [sources, relays, paofuBoards, submissions] = await Promise.all([
      prisma.source.findMany({
        where: { enabled: true },
        select: {
          id: true,
          name: true,
          baseUrl: true,
          scrapeUrl: true,
          lastStatus: true,
          firstSeenAt: true,
          _count: { select: { offers: true } },
        },
      }),
      prisma.apiRelay.findMany({
        where: { enabled: true },
        orderBy: [{ isFeatured: "desc" }, { rechargeRateCny: "asc" }],
      }),
      prisma.paofuBoard.findMany({
        orderBy: [{ sortOrder: "asc" }, { unitPriceCny: "desc" }],
      }),
      prisma.submission.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
    ]);

    const nowMs = Date.now();
    const shops: PublicDirectoryShop[] = sources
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
          lastStatus: s.lastStatus,
          firstSeenDays: Math.max(1, Math.floor((nowMs - new Date(s.firstSeenAt).getTime()) / 86400000)),
        };
      })
      .sort((a, b) => b.offerCount - a.offerCount);

    const relayItems: PublicDirectoryRelay[] = relays.map((r) => ({
      id: r.id,
      name: r.name,
      baseUrl: r.baseUrl,
      gptEff: r.rechargeRateCny * r.gptRatio,
      claudeEff: r.rechargeRateCny * r.claudeRatio,
      uptimePct: r.uptimePct,
      latencyMs: r.latencyMs,
      isFeatured: r.isFeatured,
    }));

    const paofuItems: PublicDirectoryPaofu[] = paofuBoards.map((b) => ({
      id: b.id,
      name: b.name,
      models: b.models,
      unitPriceCny: b.unitPriceCny,
      settlementCycle: b.settlement,
      status: b.status,
    }));

    const subItems: PublicSubmissionRecord[] = submissions.map((sub) => ({
      id: sub.id,
      subType: sub.subType,
      shopName: sub.shopName,
      shopDomain: safeDomain(sub.shopUrl),
      templateType: sub.templateType,
      contactMasked: maskContact(sub.contact),
      status: sub.status,
      createdDate: new Date(sub.createdAt).toISOString().slice(0, 10),
    }));

    return { shops, relays: relayItems, paofuBoards: paofuItems, submissions: subItems };
  });

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "查AI价 全网已收录 AI 担保卡网与中转渠道目录",
      url: `${siteUrl}/shops`,
      description: `当前收录 ${data.shops.length} 家担保卡网与 ${data.relays.length} 家 API 中转站实时监控名录。`,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "首页", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: "收录渠道名录", item: `${siteUrl}/shops` },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ShopsDirectoryClient {...data} />
    </>
  );
}
