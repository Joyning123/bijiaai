import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { classifyShopPlatform } from "@/lib/pricing";
import {
  getApprovedUrlKeys,
  getOfficialShowcaseList,
  normalizeUrlKey,
} from "@/lib/approved-directory";
import {
  ShopsDirectoryClient,
  type PublicDirectoryPaofu,
  type PublicDirectoryRelay,
  type PublicDirectoryShop,
  type PublicSubmissionRecord,
} from "@/components/ShopsDirectoryClient";

export const metadata: Metadata = {
  title: "官方认证收录专区 & 全网 AI 担保卡网/中转目录",
  description:
    "查AI价官方认证收录专区：集中展示经站长核验入驻的优质 AI 发卡店与 API 中转站独立展位，并与 241+ 爬虫巡检担保店铺分区清晰呈现。",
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

  const [officialShowcase, approvedKeys, data] = await Promise.all([
    getOfficialShowcaseList(),
    getApprovedUrlKeys(),
    cachedQuery("directory:shops:v2", 90_000, async () => {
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
      return { sources, relays, paofuBoards, submissions };
    }),
  ]);

  const nowMs = Date.now();
  const shops: PublicDirectoryShop[] = data.sources
    .map((s) => {
      const meta = classifyShopPlatform(s);
      const isOfficialListed =
        approvedKeys.has(normalizeUrlKey(s.scrapeUrl)) || approvedKeys.has(normalizeUrlKey(s.baseUrl));
      return {
        id: s.id,
        name: s.name,
        baseUrl: s.baseUrl,
        group: meta.group,
        isEscrow: meta.isEscrow,
        isOfficialListed,
        label: meta.shortLabel,
        offerCount: s._count.offers,
        lastStatus: s.lastStatus,
        firstSeenDays: Math.max(1, Math.floor((nowMs - new Date(s.firstSeenAt).getTime()) / 86400000)),
      };
    })
    .sort((a, b) => {
      if (a.isOfficialListed !== b.isOfficialListed) return a.isOfficialListed ? -1 : 1;
      return b.offerCount - a.offerCount;
    });

  const relayItems: PublicDirectoryRelay[] = data.relays.map((r) => ({
    id: r.id,
    name: r.name,
    baseUrl: r.baseUrl,
    gptEff: r.rechargeRateCny * r.gptRatio,
    claudeEff: r.rechargeRateCny * r.claudeRatio,
    uptimePct: r.uptimePct,
    latencyMs: r.latencyMs,
    isFeatured: r.isFeatured,
    isOfficialListed: approvedKeys.has(normalizeUrlKey(r.baseUrl)),
  }));

  const paofuItems: PublicDirectoryPaofu[] = data.paofuBoards.map((b) => ({
    id: b.id,
    name: b.name,
    models: b.models,
    unitPriceCny: b.unitPriceCny,
    settlementCycle: b.settlement,
    status: b.status,
  }));

  const subItems: PublicSubmissionRecord[] = data.submissions.map((sub) => ({
    id: sub.id,
    subType: sub.subType,
    shopName: sub.shopName,
    shopDomain: safeDomain(sub.shopUrl),
    templateType: sub.templateType,
    contactMasked: maskContact(sub.contact),
    status: sub.status,
    createdDate: new Date(sub.createdAt).toISOString().slice(0, 10),
  }));

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "查AI价 官方认证收录专区与全网担保渠道目录",
      url: `${siteUrl}/shops`,
      description: `展示 ${officialShowcase.length} 个官方认证收录展位与 ${shops.length} 家自动巡检担保店铺。`,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "首页", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: "官方收录专区", item: `${siteUrl}/shops` },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ShopsDirectoryClient
        officialShowcase={officialShowcase}
        shops={shops}
        relays={relayItems}
        paofuBoards={paofuItems}
        submissions={subItems}
      />
    </>
  );
}
