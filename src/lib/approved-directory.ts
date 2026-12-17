import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { classifyShopPlatform } from "@/lib/pricing";

export interface ApprovedShowcaseItem {
  id: string;
  subType: "shop" | "relay" | "paofu" | string;
  shopName: string;
  shopUrl: string;
  templateType: string;
  platformBadge: string;
  isEscrow: boolean;
  isPinned: boolean;
  sortOrder: number;
  expiresAt: string | null;
  contact: string;
  note: string;
  createdDate: string;
  matchedOfferCount: number | null;
  matchedRelayLatencyMs: number | null;
  matchedRelayId: string | null;
  clickCount30d: number;
}

export function normalizeUrlKey(raw: string): string {
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const path = u.pathname.replace(/\/+$/, "").toLowerCase();
    return `${host}${path}`;
  } catch {
    return (raw || "").trim().toLowerCase().replace(/\/+$/, "");
  }
}

export async function getApprovedUrlKeys(): Promise<Set<string>> {
  const list = await cachedQuery("approved:urlkeys:v1", 90_000, async () => {
    const subs = await prisma.submission.findMany({
      where: { status: "approved" },
      select: { shopUrl: true },
    });
    return subs.map((s) => normalizeUrlKey(s.shopUrl)).filter(Boolean);
  });
  return new Set(list);
}

export async function getOfficialShowcaseList(): Promise<ApprovedShowcaseItem[]> {
  return cachedQuery("approved:showcase:v2", 90_000, async () => {
    const since30d = new Date(Date.now() - 30 * 86400_000);
    const [subs, sources, relays, clickGroups] = await Promise.all([
      prisma.submission.findMany({
        where: { status: "approved" },
        orderBy: [{ isPinned: "desc" }, { sortOrder: "desc" }, { createdAt: "desc" }],
      }),
      prisma.source.findMany({
        where: { enabled: true },
        select: {
          id: true,
          baseUrl: true,
          scrapeUrl: true,
          _count: { select: { offers: true } },
        },
      }),
      prisma.apiRelay.findMany({
        where: { enabled: true },
        select: { id: true, baseUrl: true, latencyMs: true, onlineStatus: true },
      }),
      prisma.outboundClick
        .groupBy({
          by: ["targetId"],
          where: { kind: "official_shop", createdAt: { gte: since30d } },
          _count: { id: true },
        })
        .catch(() => []),
    ]);

    const clicksById = new Map<string, number>();
    for (const cg of clickGroups) {
      clicksById.set(cg.targetId, cg._count.id);
    }

    const sourceByKey = new Map<string, number>();
    for (const src of sources) {
      const k1 = normalizeUrlKey(src.scrapeUrl);
      const k2 = normalizeUrlKey(src.baseUrl);
      if (k1) sourceByKey.set(k1, Math.max(sourceByKey.get(k1) ?? 0, src._count.offers));
      if (k2) sourceByKey.set(k2, Math.max(sourceByKey.get(k2) ?? 0, src._count.offers));
    }

    const relayByKey = new Map<string, { id: string; latencyMs: number }>();
    for (const r of relays) {
      const k = normalizeUrlKey(r.baseUrl);
      if (k) relayByKey.set(k, { id: r.id, latencyMs: r.latencyMs });
    }

    const seen = new Set<string>();
    const items: ApprovedShowcaseItem[] = [];
    for (const sub of subs) {
      const urlKey = normalizeUrlKey(sub.shopUrl) || sub.shopName.trim().toLowerCase();
      if (seen.has(urlKey)) continue;
      seen.add(urlKey);

      const meta = classifyShopPlatform(sub.shopUrl);
      const relayHit = relayByKey.get(urlKey);
      const offerCnt = sourceByKey.has(urlKey) ? sourceByKey.get(urlKey)! : null;

      let badge = meta.shortLabel;
      if (sub.subType === "relay") badge = "API 中转站";
      else if (sub.subType === "paofu") badge = "跑付收量台";
      else if (meta.isEscrow) badge = meta.shortLabel;
      else badge = sub.templateType || "商户自营";

      items.push({
        id: sub.id,
        subType: sub.subType,
        shopName: sub.shopName,
        shopUrl: sub.shopUrl,
        templateType: sub.templateType,
        platformBadge: badge,
        isEscrow: sub.subType === "shop" ? meta.isEscrow : true,
        isPinned: Boolean(sub.isPinned),
        sortOrder: sub.sortOrder || 0,
        expiresAt: sub.expiresAt ? new Date(sub.expiresAt).toISOString().slice(0, 10) : null,
        contact: (sub.contact || "").slice(0, 60),
        note: (sub.note || "已通过查AI价站长人工核验收录，点击直达渠道核验实时货源与价格。").slice(0, 140),
        createdDate: new Date(sub.createdAt).toISOString().slice(0, 10),
        matchedOfferCount: offerCnt,
        matchedRelayLatencyMs: relayHit ? relayHit.latencyMs : null,
        matchedRelayId: relayHit ? relayHit.id : null,
        clickCount30d: clicksById.get(sub.id) ?? 0,
      });
    }

    return items;
  });
}
