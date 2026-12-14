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

/**
 * 检测某条报价是否为 ¥1 钓鱼/引流异常单
 */
export function detectBaitOffer(
  rawTitle: string,
  priceCny: number,
  referenceMedian: number
): { isBait: boolean; reason: string | null } {
  const lower = rawTitle.toLowerCase();
  const hitWord = BAIT_KEYWORDS.find((w) => lower.includes(w.toLowerCase()));
  if (hitWord) {
    return {
      isBait: true,
      reason: `标题命中引流/非实物词「${hitWord}」`,
    };
  }
  if (priceCny <= 2.5) {
    return {
      isBait: true,
      reason: `价格(¥${priceCny.toFixed(2)})过低，疑似引流专拍单`,
    };
  }
  if (referenceMedian > 15 && priceCny < referenceMedian * 0.35) {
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
export function rankProductOffers(offers: OfferWithSource[]) {
  const normalCandidates = offers.filter((o) => !o.isBait && o.priceCny > 2.5);
  const medianPrice = computeMedian(normalCandidates.map((o) => o.priceCny));

  const validInStock: OfferWithSource[] = [];
  const outOfStock: OfferWithSource[] = [];
  const baitOffers: OfferWithSource[] = [];

  for (const offer of offers) {
    const dynamicCheck = detectBaitOffer(offer.rawTitle, offer.priceCny, medianPrice);
    if (offer.isBait || dynamicCheck.isBait) {
      baitOffers.push({
        ...offer,
        isBait: true,
        baitReason: offer.baitReason || dynamicCheck.reason,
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

  return {
    validInStock,
    outOfStock,
    baitOffers,
    lowestPrice,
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

export function formatOperatingDays(firstSeenAt: Date): string {
  const days = Math.max(1, Math.floor((Date.now() - new Date(firstSeenAt).getTime()) / 86400000));
  if (days >= 30) {
    return `公开收录 ${Math.floor(days / 30)}个月 (${days}天)`;
  }
  return `公开收录 ${days}天`;
}
