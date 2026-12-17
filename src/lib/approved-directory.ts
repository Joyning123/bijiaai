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
  contact: string;
  note: string;
  createdDate: string;
  matchedOfferCount: number | null;
  matchedRelayLatencyMs: number | null;
  matchedRelayId: string | null;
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
  return cachedQuery("approved:showcase:v1", 90_000, async () => {
    const [subs, sources, relays] = await Promise.all([
      prisma.submission.findMany({
        where: { status: "approved" },
        orderBy: { createdAt: "desc" },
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
    ]);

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

    // Deduplicate identical submitted URLs while keeping the newest / richest note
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
        contact: (sub.contact || "").slice(0, 60),
        note: (sub.note || "已通过查AI价站长人工核验收录，点击直达渠道核验实时货源与价格。").slice(0, 140),
        createdDate: new Date(sub.createdAt).toISOString().slice(0, 10),
        matchedOfferCount: offerCnt,
        matchedRelayLatencyMs: relayHit ? relayHit.latencyMs : null,
        matchedRelayId: relayHit ? relayHit.id : null,
      });
    }

    return items;
  });
}
