import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { classifyShopPlatform, isMicroPriceSku, rankProductOffers } from "@/lib/pricing";
import { ContactWidget } from "@/components/ContactWidget";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { SiteHeaderClient, type SearchIndexItem } from "@/components/SiteHeaderClient";
import "./globals.css";

const defaultSiteName = process.env.NEXT_PUBLIC_SITE_NAME || "查AI价 (ChaAIJia.com)";

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${defaultSiteName} Pro - AI 订阅比价、Codex 额度与接码、虚拟卡自充与 API 中转测速终端`,
    template: `%s | ${defaultSiteName}`,
  },
  description:
    "实时聚合 238+ 16688 与链动担保卡网的 ChatGPT Plus/Pro、Codex 额度点数与提链、OpenAI/反重力接码、Gemini Pro、Claude Max、Kiro 与纯净海外邮箱底价，提供 ZovoCard 虚拟卡官号防封自充与 API 中转实时测速。",
  keywords: [
    "查AI价",
    "AI订阅比价",
    "ChatGPT Plus代充",
    "Codex额度充值",
    "Codex接码",
    "OpenAI接码",
    "反重力扫码",
    "Gemini Pro年卡",
    "Claude Max",
    "Kiro Pro",
    "ZovoCard虚拟卡",
    "AI API中转测速",
    "TTKey",
  ],
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: SITE_URL,
    siteName: defaultSiteName,
    title: `${defaultSiteName} Pro - 全网 AI 订阅、Codex 接码、虚拟卡与 API 中转实时比价终端`,
    description:
      "238+ 担保店铺实时比价，自动标出质保底价并剔除 ¥1 钓鱼单，覆盖 20 大 AI 品类、ZovoCard 官号自充与低倍率 API 中转测速。",
  },
  twitter: {
    card: "summary_large_image",
    title: `${defaultSiteName} Pro - AI 订阅、Codex 接码与 API 中转实时比价终端`,
    description: "238+ 担保店铺 20 大 AI SKU 实时比价 + 虚拟卡自充 + API 中转测速",
  },
};

async function getLayoutShellData() {
  return cachedQuery("layout:shell:v3", 180_000, async () => {
    const [settingRaw, products, relays, articles] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { id: "default" } }).catch(() => null),
      prisma.product.findMany({
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          slug: true,
          name: true,
          brand: true,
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
        },
      }),
      prisma.apiRelay.findMany({
        where: { enabled: true },
        orderBy: [{ isFeatured: "desc" }, { rechargeRateCny: "asc" }],
        take: 8,
        select: {
          id: true,
          name: true,
          baseUrl: true,
          rechargeRateCny: true,
          gptRatio: true,
          claudeRatio: true,
          latencyMs: true,
        },
      }),
      prisma.article.findMany({
        orderBy: { publishedAt: "desc" },
        take: 15,
        select: { slug: true, title: true, category: true },
      }),
    ]);

    const tickerItems: Array<{ name: string; price: string; tag: string; href: string }> = [];
    const searchIndex: SearchIndexItem[] = [];

    for (const p of products) {
      // Lightweight lowest escrow calculation
      const stats = rankProductOffers(p.offers as never, { allowMicroPrice: isMicroPriceSku(p.officialPriceCny) });
      const escrow = stats.validInStock.filter((o) => classifyShopPlatform(o.source).isEscrow);
      const low = escrow[0]?.priceCny ?? stats.lowestPrice;
      const shopCount = new Set((escrow.length ? escrow : stats.validInStock).map((o) => o.source.id)).size;

      if (low && tickerItems.length < 6) {
        const cleanBase = p.name
          .split(/[\/（(]/)[0]
          .replace(/(成品号|代充|独享月卡|满血订阅|订阅对比|与.*$)/g, "")
          .trim();
        const shortLabel =
          cleanBase.toLowerCase().startsWith(p.brand.toLowerCase())
            ? cleanBase
            : `${p.brand} ${cleanBase}`;
        tickerItems.push({
          name: shortLabel.slice(0, 18),
          price: `¥${low < 10 ? low.toFixed(2) : low.toFixed(1)}`,
          tag: shopCount > 0 ? `${shopCount}店` : "行情",
          href: `/products/${p.slug}`,
        });
      }
      searchIndex.push({
        kind: "product",
        title: p.name,
        subtitle: `${p.brand} · ${shopCount} 家担保现货 · 官价 ¥${Math.round(p.officialPriceCny)}`,
        badge: low ? `¥${low < 10 ? low.toFixed(2) : low.toFixed(1)}` : "查看",
        href: `/products/${p.slug}`,
      });
    }

    const ttkey = relays[0];
    if (ttkey) {
      tickerItems.push({
        name: "TTKey GPT API",
        price: `¥${(ttkey.rechargeRateCny * ttkey.gptRatio).toFixed(2)}/刀`,
        tag: `${ttkey.gptRatio}x`,
        href: "/relays",
      });
    }
    tickerItems.push({
      name: "ZovoCard 虚拟卡",
      price: "官号防封自充",
      tag: "FM2RZZUF",
      href: "/vcards",
    });

    for (const r of relays) {
      searchIndex.push({
        kind: "relay",
        title: `[API中转] ${r.name}`,
        subtitle: `GPT ${(r.rechargeRateCny * r.gptRatio).toFixed(2)}x · Claude ${(r.rechargeRateCny * r.claudeRatio).toFixed(2)}x · ${r.latencyMs}ms`,
        badge: "中转榜",
        href: "/relays",
      });
    }
    for (const a of articles) {
      searchIndex.push({
        kind: "article",
        title: `[AI资讯] ${a.title}`,
        subtitle: a.category,
        badge: "阅读",
        href: `/guides/${a.slug}`,
      });
    }

    return { setting: settingRaw, tickerItems, searchIndex };
  });
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { setting, tickerItems, searchIndex } = await getLayoutShellData();

  const contactInfo = {
    telegramUser: setting?.telegramUser || "@Jojo886",
    telegramGroup: setting?.telegramGroup || "https://t.me/Jojo886",
    qqGroup: setting?.qqGroup || "3474338815",
    wechatId: setting?.wechatId || "Chuanxi0099",
    wechatQrUrl: setting?.wechatQrUrl || "/wechat-group-qr.jpg",
    contactEmail: setting?.contactEmail || "bd@chaaijia.com",
    contactNote: setting?.contactNote || "",
  };

  const tickerDup = [...tickerItems, ...tickerItems];

  return (
    <html lang="zh-CN">
      <body className="min-h-screen flex flex-col bg-[#f6f8fb] pb-[76px] md:pb-0 text-[#0b1220] antialiased overflow-x-hidden">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: setting?.siteName || "查AI价",
                alternateName: "ChaAIJia",
                url: SITE_URL,
                potentialAction: {
                  "@type": "SearchAction",
                  target: `${SITE_URL}/guides?q={search_term_string}`,
                  "query-input": "required name=search_term_string",
                },
              },
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                name: setting?.siteName || "查AI价",
                url: SITE_URL,
                email: contactInfo.contactEmail,
              },
            ]),
          }}
        />
        {/* Top Live CHAAIJIA INDEX Financial Ticker */}
        <div className="flex h-[34px] items-center overflow-hidden border-b border-slate-800 bg-[#0b1220] text-xs text-slate-300">
          <div className="z-10 flex h-full shrink-0 items-center gap-1.5 border-r border-slate-800 bg-[#111c33] px-3 text-[11px] font-extrabold tracking-wider text-white">
            <span className="h-[7px] w-[7px] rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(16,185,129,0.25)] animate-pulse" />
            <span>CHAAIJIA INDEX</span>
          </div>
          <div className="flex-1 overflow-hidden">
            <div className="ticker-track">
              {tickerDup.map((item, i) => (
                <Link
                  key={`${item.name}-${i}`}
                  href={item.href}
                  className="inline-flex items-center gap-1.5 hover:text-white transition"
                >
                  <span className="font-medium text-slate-400">{item.name}</span>
                  <span className="font-bold text-white tnum">{item.price}</span>
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    {item.tag}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Commercial Sticky Header + Search Modal + Responsive Strip */}
        <SiteHeaderClient
          siteName={setting?.siteName || "查AI价"}
          contactInfo={contactInfo}
          searchIndex={searchIndex}
        />

        <main className="flex-1">{children}</main>

        {/* Desktop Floating Contact Pill + Mobile Fixed Bottom Nav */}
        <ContactWidget info={contactInfo} variant="floating" />
        <MobileBottomNav />

        {/* Clean Commercial Footer */}
        <footer className="mt-12 border-t border-slate-200 bg-white py-7 text-xs text-slate-500">
          <div className="mx-auto flex max-w-[1280px] flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-4 sm:px-5">
            <div className="space-y-1">
              <div>
                <strong className="text-slate-900">{setting?.siteName || "查AI价"} (ChaAIJia.com)</strong>{" "}
                · 全网 AI 订阅实时比价、虚拟卡官号自充、API 测速与跑付行情终端
              </div>
              <div className="text-[11.5px] text-slate-400">
                站长微信 <strong className="font-mono text-slate-600">{contactInfo.wechatId}</strong> · QQ群{" "}
                <strong className="font-mono text-slate-600">{contactInfo.qqGroup}</strong> · TG{" "}
                <strong className="font-mono text-slate-600">{contactInfo.telegramUser}</strong> · 邮箱{" "}
                <strong className="font-mono text-slate-600">{contactInfo.contactEmail}</strong>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/shops"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-100"
              >
                收录名录
              </Link>
              <Link
                href="/submit"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-100"
              >
                免费投稿收录
              </Link>
              <ContactWidget info={contactInfo} variant="footer" />
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
