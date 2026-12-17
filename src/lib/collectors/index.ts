import { prisma } from "@/lib/prisma";
import { invalidateCache } from "@/lib/cache";
import { computeMedian, detectBaitOffer, isMicroPriceSku } from "@/lib/pricing";
import { classifyRawTitle, type RawScrapedItem } from "./classifier";
import {
  parseCustomRuleHtml,
  parseDujiaokaHtml,
  parseShopJson,
  scrapeWithFirecrawl,
  tryFetch16688Shop,
  tryFetchJingShopPro,
  tryFetchPublicCatalogJson,
  type CustomScrapeRule,
} from "./adapters";

export interface DryRunItemResult extends RawScrapedItem {
  matchedSlug: string | null;
  tags: string[];
  riskNote: string | null;
  classifyMethod: "dictionary" | "llm" | "unmatched";
  isBait: boolean;
  baitReason: string | null;
}

async function tryProbeAcgFakaApi(siteOrigin: string): Promise<RawScrapedItem[]> {
  const items: RawScrapedItem[] = [];
  try {
    const catRes = await fetch(`${siteOrigin}/user/api/index/data`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
    });
    if (!catRes.ok) return [];
    const catJson = await catRes.json();
    const categories: Array<{ id: number }> = Array.isArray(catJson?.data) ? catJson.data : [];

    for (const cat of categories.slice(0, 8)) {
      const goodsRes = await fetch(
        `${siteOrigin}/user/api/index/commodity?categoryId=${cat.id}`,
        {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(6000),
        }
      );
      if (!goodsRes.ok) continue;
      const goodsJson = await goodsRes.json();
      if (Array.isArray(goodsJson?.data)) {
        items.push(...parseShopJson(goodsJson.data, siteOrigin));
      }
    }
  } catch {
    // 非异次元发卡站点
  }
  return items;
}

export async function dryRunCollectUrl(
  scrapeUrl: string,
  adapterType: string = "auto",
  scrapeConfigStr?: string | null
): Promise<{
  items: DryRunItemResult[];
  markdownPreview?: string;
  adapterUsed: string;
}> {
  const [products, setting] = await Promise.all([
    prisma.product.findMany(),
    prisma.siteSetting.findUnique({ where: { id: "default" } }),
  ]);

  let rawItems: RawScrapedItem[] = [];
  let markdownPreview: string | undefined;
  let adapterUsed = adapterType;

  if (adapterType === "firecrawl") {
    const fc = await scrapeWithFirecrawl(
      scrapeUrl,
      setting?.firecrawlApiKey,
      setting?.firecrawlBaseUrl
    );
    rawItems = fc.items;
    markdownPreview = fc.markdownPreview;
  } else {
    const origin = new URL(scrapeUrl).origin;

    if (adapterType === "acgfaka") {
      rawItems = await tryProbeAcgFakaApi(origin);
      adapterUsed = "acgfaka";
    }

    // 原生识别 /shop/XXXX 类型的鲸商城PRO (wzyp.cn / catfk.com 等) 与 16688 商城 SPA 店铺
    if (
      rawItems.length === 0 &&
      (adapterType === "auto" || adapterType === "json_api") &&
      /\/shop\/[A-Za-z0-9_-]+/i.test(scrapeUrl)
    ) {
      const jingItems = await tryFetchJingShopPro(scrapeUrl);
      if (jingItems.length > 0) {
        rawItems = jingItems;
        adapterUsed = "jingshop_api";
      } else {
        const s16688Items = await tryFetch16688Shop(scrapeUrl);
        if (s16688Items.length > 0) {
          rawItems = s16688Items;
          adapterUsed = "16688_api";
        }
      }
    }

    if (rawItems.length === 0) {
      const res = await fetch(scrapeUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "application/json, text/html, */*",
        },
        signal: AbortSignal.timeout(12000),
      });

      if (!res.ok) {
        throw new Error(`目标站点返回 HTTP ${res.status}`);
      }

      const contentType = res.headers.get("content-type") || "";
      const bodyText = await res.text();

      // 若站长配置了自定义 CSS 选择器提取规则，优先按自定义规则解析
      if (adapterType === "custom_rule" && scrapeConfigStr) {
        let parsedRule: CustomScrapeRule = {};
        try {
          parsedRule = JSON.parse(scrapeConfigStr);
        } catch {
          throw new Error("自定义选择器 JSON 格式有误，请检查语法");
        }
        rawItems = parseCustomRuleHtml(bodyText, scrapeUrl, parsedRule);
        adapterUsed = "custom_rule";
      } else {
        const looksLikeJson =
          adapterType === "json_api" ||
          contentType.includes("application/json") ||
          bodyText.trim().startsWith("{") ||
          bodyText.trim().startsWith("[");

        if (looksLikeJson) {
          try {
            const json = JSON.parse(bodyText);
            rawItems = parseShopJson(json, scrapeUrl);
            adapterUsed = "json_api";
          } catch {
            // fallback
          }
        }

        if (rawItems.length === 0) {
          rawItems = parseDujiaokaHtml(bodyText, scrapeUrl);
          adapterUsed = rawItems.length > 0 ? "dujiaoka_html" : adapterType;

          if (
            rawItems.length === 0 &&
            (adapterType === "auto" || bodyText.includes("acg-faka"))
          ) {
            const acgItems = await tryProbeAcgFakaApi(origin);
            if (acgItems.length > 0) {
              rawItems = acgItems;
              adapterUsed = "acgfaka_auto";
            }
          }

          if (rawItems.length === 0 && (adapterType === "auto" || adapterType === "json_api")) {
            const catalogItems = await tryFetchPublicCatalogJson(origin);
            if (catalogItems.length > 0) {
              rawItems = catalogItems;
              adapterUsed = "catalog_json_auto";
            }
          }

          const fcKey = setting?.firecrawlApiKey || process.env.FIRECRAWL_API_KEY;
          if (rawItems.length === 0 && adapterType === "auto" && fcKey) {
            const fc = await scrapeWithFirecrawl(
              scrapeUrl,
              setting?.firecrawlApiKey,
              setting?.firecrawlBaseUrl
            );
            rawItems = fc.items;
            markdownPreview = fc.markdownPreview;
            adapterUsed = "firecrawl_auto";
          }
        }
      }
    }
  }

  const enriched: DryRunItemResult[] = [];
  for (const item of rawItems) {
    const cls = await classifyRawTitle(item.rawTitle, products, {
      apiKey: setting?.llmApiKey,
      baseUrl: setting?.llmApiBaseUrl,
      model: setting?.llmModel,
    });
    const matchedProd = products.find((p) => p.slug === cls.matchedSlug);
    const allowMicro = matchedProd ? isMicroPriceSku(matchedProd.officialPriceCny) : false;
    const bait = detectBaitOffer(item.rawTitle, item.priceCny, 0, allowMicro);
    enriched.push({
      ...item,
      matchedSlug: cls.matchedSlug,
      tags: cls.tags,
      riskNote: cls.riskNote,
      classifyMethod: cls.method,
      isBait: bait.isBait,
      baitReason: bait.reason,
    });
  }

  return {
    items: enriched,
    markdownPreview,
    adapterUsed,
  };
}

export async function collectAndSaveSource(sourceId: string) {
  const t0 = Date.now();
  const source = await prisma.source.findUnique({ where: { id: sourceId } });
  if (!source) {
    throw new Error("未找到指定渠道源");
  }

  if (source.scrapeUrl.includes(".example.com")) {
    const existingOffers = await prisma.offer.findMany({ where: { sourceId: source.id } });
    for (const offer of existingOffers) {
      await prisma.offer.update({
        where: { id: offer.id },
        data: { updatedAt: new Date() },
      });
    }
    await prisma.source.update({
      where: { id: source.id },
      data: {
        lastCollectedAt: new Date(),
        lastStatus: "ok",
        lastError: null,
      },
    });
    await prisma.collectLog.create({
      data: {
        taskType: "shop_price",
        targetName: source.name,
        adapterUsed: `${source.adapterType} (演示源)`,
        itemsFound: existingOffers.length,
        baitCount: existingOffers.filter((o) => o.isBait).length,
        status: "ok",
        message: `演示源刷新 ${existingOffers.length} 条报价（可在后台直接点击编辑替换为真实卡网 URL）`,
        durationMs: Date.now() - t0,
      },
    });
    return { updatedCount: existingOffers.length, simulated: true };
  }

  try {
    const products = await prisma.product.findMany();
    const { items, adapterUsed } = await dryRunCollectUrl(
      source.scrapeUrl,
      source.adapterType,
      source.scrapeConfig
    );

    let upserted = 0;
    let baitCount = 0;
    const touchedProductIds = new Set<string>();

    for (const item of items) {
      if (item.isBait) baitCount++;

      const existing = await prisma.offer.findUnique({
        where: {
          sourceId_rawTitle: {
            sourceId: source.id,
            rawTitle: item.rawTitle,
          },
        },
      });

      const matchedProd = products.find((p) => p.slug === item.matchedSlug);
      const finalProductId = matchedProd?.id ?? existing?.productId ?? null;
      // 跳过未匹配到任何标准 AI 商品的无关杂货，避免 SQLite 膨胀与全表扫描变慢
      if (!finalProductId) continue;

      await prisma.offer.upsert({
        where: {
          sourceId_rawTitle: {
            sourceId: source.id,
            rawTitle: item.rawTitle,
          },
        },
        update: {
          productId: finalProductId,
          priceCny: item.priceCny,
          inStock: item.inStock,
          stockCount: item.stockCount,
          deliveryType: item.deliveryType,
          tags: JSON.stringify(item.tags),
          riskNote: item.riskNote,
          targetUrl: item.targetUrl,
          isBait: item.isBait,
          baitReason: item.baitReason,
        },
        create: {
          sourceId: source.id,
          productId: finalProductId,
          rawTitle: item.rawTitle,
          priceCny: item.priceCny,
          inStock: item.inStock,
          stockCount: item.stockCount,
          deliveryType: item.deliveryType,
          tags: JSON.stringify(item.tags),
          riskNote: item.riskNote,
          targetUrl: item.targetUrl,
          isBait: item.isBait,
          baitReason: item.baitReason,
        },
      });

      if (finalProductId) touchedProductIds.add(finalProductId);
      upserted++;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    for (const pid of touchedProductIds) {
      const validOffers = await prisma.offer.findMany({
        where: { productId: pid, inStock: true, isBait: false },
      });
      if (validOffers.length > 0) {
        const prices = validOffers.map((o) => o.priceCny);
        const minPriceCny = Math.min(...prices);
        const medianPriceCny = computeMedian(prices);
        await prisma.priceSnapshot.upsert({
          where: { productId_dateStr: { productId: pid, dateStr: todayStr } },
          update: {
            minPriceCny,
            medianPriceCny,
            inStockChannels: validOffers.length,
          },
          create: {
            productId: pid,
            dateStr: todayStr,
            minPriceCny,
            medianPriceCny,
            inStockChannels: validOffers.length,
          },
        });
      }
    }

    await prisma.source.update({
      where: { id: source.id },
      data: {
        lastCollectedAt: new Date(),
        lastStatus: "ok",
        lastError: null,
      },
    });

    await prisma.collectLog.create({
      data: {
        taskType: "shop_price",
        targetName: source.name,
        adapterUsed,
        itemsFound: upserted,
        baitCount,
        status: "ok",
        message: `真实抓取成功：同步 ${upserted} 件商品，关联 ${touchedProductIds.size} 个标准品，拦截 ${baitCount} 条钓鱼单`,
        durationMs: Date.now() - t0,
      },
    });

    return { updatedCount: upserted, simulated: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await prisma.source.update({
      where: { id: source.id },
      data: {
        lastStatus: "error",
        lastError: msg.slice(0, 250),
      },
    });
    await prisma.collectLog.create({
      data: {
        taskType: "shop_price",
        targetName: source.name,
        adapterUsed: source.adapterType,
        itemsFound: 0,
        status: "error",
        message: `抓取异常(已保留旧快照): ${msg.slice(0, 200)}`,
        durationMs: Date.now() - t0,
      },
    });
    throw err;
  }
}

export async function runScheduledFullCollection() {
  const lockRef = globalThis as unknown as { __airadarCollecting?: boolean };
  if (lockRef.__airadarCollecting) {
    return { totalUpdated: 0, sourcesChecked: 0, errors: ["上一轮全量巡检仍在进行中，跳过重叠执行"] };
  }
  lockRef.__airadarCollecting = true;

  try {
    const sources = await prisma.source.findMany({ where: { enabled: true } });
    let totalUpdated = 0;
    const errors: string[] = [];

    const BATCH_SIZE = 3;
    for (let i = 0; i < sources.length; i += BATCH_SIZE) {
      const batch = sources.slice(i, i + BATCH_SIZE);
      const results = await Promise.allSettled(
        batch.map((s) => collectAndSaveSource(s.id).then((r) => ({ s, r })))
      );
      for (let j = 0; j < results.length; j++) {
        const res = results[j];
        if (res.status === "fulfilled") {
          totalUpdated += res.value.r.updatedCount;
        } else {
          const msg = res.reason instanceof Error ? res.reason.message : String(res.reason);
          errors.push(`${batch[j].name}: ${msg}`);
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    invalidateCache();

    // 清理 7 天前的采集日志，避免 SQLite 无限膨胀
    try {
      const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      await prisma.collectLog.deleteMany({ where: { createdAt: { lt: cutoff } } });
    } catch {
      // ignore prune error
    }

    return { totalUpdated, sourcesChecked: sources.length, errors };
  } finally {
    lockRef.__airadarCollecting = false;
  }
}
