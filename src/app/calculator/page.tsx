import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { classifyShopPlatform, rankProductOffers } from "@/lib/pricing";
import { CostCalculatorClient } from "@/components/CostCalculatorClient";

export const metadata: Metadata = {
  title: "AI 订阅与 API 成本对比计算器 - 官方原价 vs 16688月卡 vs TTKey中转",
  description:
    "按每月 GPT / Claude Token 消耗量与团队人数，实时测算官方订阅、第三方卡网月卡与低倍率 API 中转的真实人民币支出差价。",
  alternates: { canonical: "/calculator" },
};

export const dynamic = "force-dynamic";

export default async function CalculatorPage() {
  const data = await cachedQuery("calculator:seed", 120_000, async () => {
    const [ttkey, products] = await Promise.all([
      prisma.apiRelay.findFirst({
        where: { enabled: true },
        orderBy: [{ isFeatured: "desc" }, { rechargeRateCny: "asc" }],
      }),
      prisma.product.findMany({
        where: { slug: { in: ["chatgpt-plus-month", "claude-pro-month", "claude-max-month"] } },
        include: { offers: { where: { source: { enabled: true } }, include: { source: true } } },
      }),
    ]);

    const getLow = (slug: string, fallback: number) => {
      const p = products.find((x) => x.slug === slug);
      if (!p) return fallback;
      const s = rankProductOffers(p.offers);
      const esc = s.validInStock.filter((o) => classifyShopPlatform(o.source).isEscrow);
      return esc[0]?.priceCny ?? s.lowestPrice ?? fallback;
    };

    return {
      ttkeyId: ttkey?.id ?? null,
      gptEff: ttkey ? Number((ttkey.rechargeRateCny * ttkey.gptRatio).toFixed(2)) : 0.15,
      claudeEff: ttkey ? Number((ttkey.rechargeRateCny * ttkey.claudeRatio).toFixed(2)) : 0.3,
      plusLow: getLow("chatgpt-plus-month", 25),
      claudeProLow: getLow("claude-pro-month", 130),
      claudeMaxLow: getLow("claude-max-month", 526),
    };
  });

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "查AI价 AI 订阅与 API 成本对比计算器",
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web",
    url: `${siteUrl}/calculator`,
    offers: { "@type": "Offer", price: "0", priceCurrency: "CNY" },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <CostCalculatorClient {...data} />
    </>
  );
}
