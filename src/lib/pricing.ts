import type { Offer, Product, Source } from "@prisma/client";

export type OfferWithSource = Offer & {
  source: Source;
};

// 引流钓鱼关键词黑名单
const BAIT_KEYWORDS = [
  "补差价",
  "勿直接拍",
  "勿拍",
  "联系客服改价",
  "教程",
  "售后专用",
  "1元专拍",
  "测试链接",
  "防拍",
  "押金",
];

/**
 * 计算中位数
 */
export function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
}

export function isMicroPriceSku(officialPriceCny: number): boolean {
  return officialPriceCny <= 15;
}

const WARRANTY_RE = /质保|保\s*\d+\s*(天|月|周|小时)|保首登|售后|包补|包赔|翻车包换|官方直充|正规代充/i;

/**
 * 检测某条报价是否为 ¥1 钓鱼/引流异常单（兼容接码/邮箱/工具类微单价商品）
 */
export function detectBaitOffer(
  rawTitle: string,
  priceCny: number,
  referenceMedian: number,
  allowMicroPrice = false
): { isBait: boolean; reason: string | null } {
  const lower = rawTitle.toLowerCase();
  const hitWord = BAIT_KEYWORDS.find((w) => {
    if (allowMicroPrice && w === "教程") return false;
    return lower.includes(w.toLowerCase());
  });
  if (hitWord) {
    return {
      isBait: true,
      reason: `标题命中引流/非实物词「${hitWord}」`,
    };
  }
  const minPrice = allowMicroPrice ? 0.04 : 2.5;
  if (priceCny <= minPrice) {
    return {
      isBait: true,
      reason: `价格(¥${priceCny.toFixed(2)})过低，疑似引流专拍单`,
    };
  }
  if (!allowMicroPrice && referenceMedian > 15 && priceCny < referenceMedian * 0.35) {
    return {
      isBait: true,
      reason: `价格(¥${priceCny.toFixed(2)})低于市场中位价(¥${referenceMedian.toFixed(2)})的 35%，触发异常低价熔断`,
    };
  }
  return { isBait: false, reason: null };
}

/**
 * 对某个标准 SKU 下的所有报价进行分层防作弊排序：
 * 1. 有效现货（有货 && 非钓鱼单）：按价格升序；价差 <= ¥1.5 时按店铺收录老资历优先
 * 2. 缺货正常单（缺货 && 非钓鱼单）：沉底展示，不参与最低价计算
 * 3. 疑似钓鱼/引流异常单（isBait）：单独折叠到最底部警告区
 */
export function rankProductOffers(
  offers: OfferWithSource[],
  options?: { allowMicroPrice?: boolean }
) {
  const allowMicroPrice = Boolean(options?.allowMicroPrice);
  const minFloor = allowMicroPrice ? 0.04 : 2.5;
  const normalCandidates = offers.filter((o) => o.priceCny > minFloor && !detectBaitOffer(o.rawTitle, o.priceCny, 0, allowMicroPrice).isBait);
  const medianPrice = computeMedian(normalCandidates.map((o) => o.priceCny));

  const validInStock: OfferWithSource[] = [];
  const outOfStock: OfferWithSource[] = [];
  const baitOffers: OfferWithSource[] = [];

  for (const offer of offers) {
    const dynamicCheck = detectBaitOffer(offer.rawTitle, offer.priceCny, medianPrice, allowMicroPrice);
    const persistedBait = !allowMicroPrice && offer.isBait;
    if (persistedBait || dynamicCheck.isBait) {
      baitOffers.push({
        ...offer,
        isBait: true,
        baitReason: dynamicCheck.reason || offer.baitReason,
      });
    } else if (!offer.inStock || (offer.stockCount !== null && offer.stockCount <= 0)) {
      outOfStock.push(offer);
    } else {
      validInStock.push(offer);
    }
  }

  validInStock.sort((a, b) => {
    const diff = a.priceCny - b.priceCny;
    if (Math.abs(diff) <= 1.5) {
      // 同价位优先排收录更久的老店
      return a.source.firstSeenAt.getTime() - b.source.firstSeenAt.getTime();
    }
    return diff;
  });

  outOfStock.sort((a, b) => a.priceCny - b.priceCny);

  const lowestPrice = validInStock.length > 0 ? validInStock[0].priceCny : null;
  const highestPrice =
    validInStock.length > 0 ? validInStock[validInStock.length - 1].priceCny : null;

  const warrantyOffers = validInStock.filter((o) => WARRANTY_RE.test(o.rawTitle));
  const warrantyLowestPrice = warrantyOffers.length > 0 ? warrantyOffers[0].priceCny : null;

  return {
    validInStock,
    outOfStock,
    baitOffers,
    lowestPrice,
    warrantyLowestPrice,
    highestPrice,
    medianPrice: medianPrice || null,
    inStockCount: validInStock.length,
  };
}

/**
 * 生成 Google / Bing 最喜欢的 Product + AggregateOffer 结构化数据 (JSON-LD)
 * 让搜索结果直接显示“价格区间 ¥41.20 - ¥168.00 · 4 个渠道有货”
 */
export function buildProductJsonLd(
  product: Product,
  stats: ReturnType<typeof rankProductOffers>,
  siteUrl: string
) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    brand: {
      "@type": "Brand",
      name: product.brand,
    },
    description: product.summary,
    url: `${siteUrl}/products/${product.slug}`,
    offers:
      stats.lowestPrice !== null
        ? {
            "@type": "AggregateOffer",
            priceCurrency: "CNY",
            lowPrice: stats.lowestPrice.toFixed(2),
            highPrice: (stats.highestPrice ?? stats.lowestPrice).toFixed(2),
            offerCount: stats.inStockCount,
            availability:
              stats.inStockCount > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
          }
        : undefined,
  };
}

export function formatRelativeTime(date: Date | null | undefined): string {
  if (!date) return "未同步";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (diffSec < 60) return "刚刚";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}小时前`;
  const days = Math.floor(hours / 24);
  return `${days}天前`;
}

export type ShopGroupType = "escrow_16688" | "escrow_liandong" | "standalone";

export interface ShopPlatformMeta {
  group: ShopGroupType;
  isEscrow: boolean;
  badge: string;
  shortLabel: string;
}

const LIANDONG_ESCROW_HOSTS = [
  "ldxp.cn",
  "wzyp.cn",
  "catfk.com",
  "9.plus",
  "shuka.cc",
  "shop.niudan.cc",
];

/**
 * 识别店铺归属平台类型：
 * 1. escrow_16688: 16688 数字商城子店铺（大平台 T+1 压款结算、可投诉冻结）
 * 2. escrow_liandong: 链动小铺 / 猫卡 / 鲸商城等大型多商户寄售担保平台 (/shop/XXXX)
 * 3. standalone: 个人独立域名自建发卡站（无第三方寄售平台压款担保，需提示跑路风险）
 */
export function classifyShopPlatform(urlOrSource: string | { baseUrl?: string; scrapeUrl?: string }): ShopPlatformMeta {
  const rawUrl =
    typeof urlOrSource === "string"
      ? urlOrSource
      : urlOrSource.scrapeUrl || urlOrSource.baseUrl || "";
  let host = "";
  let pathname = "";
  try {
    const parsed = new URL(rawUrl);
    host = parsed.hostname.toLowerCase();
    pathname = parsed.pathname.toLowerCase();
  } catch {
    host = rawUrl.toLowerCase();
  }

  if (host === "16688.com.cn" || host.endsWith(".16688.com.cn")) {
    return {
      group: "escrow_16688",
      isEscrow: true,
      badge: "🛡️ 16688平台担保",
      shortLabel: "16688担保",
    };
  }

  const isLiandongHost = LIANDONG_ESCROW_HOSTS.some(
    (d) => host === d || host.endsWith(`.${d}`)
  );
  if (isLiandongHost && pathname.includes("/shop/")) {
    return {
      group: "escrow_liandong",
      isEscrow: true,
      badge: "🛡️ 链动/寄售担保",
      shortLabel: "链动系担保",
    };
  }

  return {
    group: "standalone",
    isEscrow: false,
    badge: "⚠️ 个人独立自建站",
    shortLabel: "独立自建站",
  };
}

export function formatOperatingDays(firstSeenAt: Date): string {
  const days = Math.max(1, Math.floor((Date.now() - new Date(firstSeenAt).getTime()) / 86400000));
  if (days >= 30) {
    return `公开收录 ${Math.floor(days / 30)}个月 (${days}天)`;
  }
  return `公开收录 ${days}天`;
}
