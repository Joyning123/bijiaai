import * as cheerio from "cheerio";
import type { RawScrapedItem } from "./classifier";

export interface CustomScrapeRule {
  itemSelector?: string;
  titleSelector?: string;
  priceSelector?: string;
  stockSelector?: string;
  linkSelector?: string;
}

/**
 * 自定义 CSS 选择器提取器（供站长在后台针对特殊网页配置自定义标签规则）
 */
export function parseCustomRuleHtml(
  html: string,
  baseUrl: string,
  rule: CustomScrapeRule
): RawScrapedItem[] {
  const $ = cheerio.load(html);
  const items: RawScrapedItem[] = [];
  const itemSel = rule.itemSelector || ".goods-card, .product-item, tr";

  $(itemSel).each((_, el) => {
    const box = $(el);
    const rawTitle = (
      rule.titleSelector ? box.find(rule.titleSelector).first().text() : box.text()
    )
      .replace(/\s+/g, " ")
      .trim();
    if (!rawTitle || rawTitle.length < 2) return;

    const priceText = (
      rule.priceSelector ? box.find(rule.priceSelector).first().text() : box.text()
    ).trim();
    const m =
      priceText.match(/[¥￥$]?\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/) ||
      box.text().match(/[¥￥]\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/);
    if (!m) return;
    const priceCny = parseFloat(m[1].replace(/,/g, ""));
    if (isNaN(priceCny) || priceCny <= 0) return;

    const stockText = rule.stockSelector
      ? box.find(rule.stockSelector).first().text()
      : box.text();
    let inStock = !/缺货|售罄|已售完/.test(stockText);
    let stockCount: number | null = null;
    const sm = stockText.match(/(\d+)/);
    if (rule.stockSelector && sm) {
      stockCount = parseInt(sm[1], 10);
      inStock = stockCount > 0;
    }

    const href = rule.linkSelector
      ? box.find(rule.linkSelector).first().attr("href")
      : box.find("a[href]").first().attr("href") || box.attr("href");

    items.push({
      rawTitle: rawTitle.slice(0, 140),
      priceCny,
      inStock,
      stockCount,
      deliveryType: /人工|代充/.test(rawTitle) ? "人工发货" : "自动发货",
      targetUrl: resolveUrl(href || "", baseUrl),
    });
  });

  return items;
}

/**
 * 从现代发卡站内嵌的 <script type="application/ld+json"> (Schema.org Product / ItemList) 提取结构化商品
 */
function extractJsonLdProducts($: cheerio.CheerioAPI, baseUrl: string): RawScrapedItem[] {
  const results: RawScrapedItem[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).html();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const walk = (node: unknown) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) {
          node.forEach(walk);
          return;
        }
        const obj = node as Record<string, unknown>;
        if (obj["@type"] === "Product" && obj.name) {
          const offers = obj.offers as Record<string, unknown> | undefined;
          const rawPrice = offers?.price ?? offers?.lowPrice;
          const priceCny = parseFloat(String(rawPrice ?? ""));
          if (!isNaN(priceCny) && priceCny > 0 && priceCny < 50000) {
            const avail = String(offers?.availability || "");
            const inStock = !avail.toLowerCase().includes("outofstock");
            const url = String(offers?.url || obj.url || baseUrl);
            results.push({
              rawTitle: String(obj.name).trim().slice(0, 140),
              priceCny,
              inStock,
              stockCount: null,
              deliveryType: /人工/.test(String(obj.name)) ? "人工发货" : "自动发货",
              targetUrl: resolveUrl(url, baseUrl),
            });
          }
        }
        for (const v of Object.values(obj)) {
          if (v && typeof v === "object") walk(v);
        }
      };
      walk(parsed);
    } catch {
      // ignore invalid json-ld
    }
  });
  return results;
}

/**
 * 独角数卡 (Dujiaoka)、链动独立站、表格型发卡站及通用卡片式发卡网 HTML 全能提取器
 */
export function parseDujiaokaHtml(html: string, baseUrl: string): RawScrapedItem[] {
  const $ = cheerio.load(html);
  const items: RawScrapedItem[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: RawScrapedItem) => {
    const cleanTitle = item.rawTitle.replace(/\s+/g, " ").trim();
    if (cleanTitle.length < 3 || cleanTitle.length > 140) return;
    if (/^(商品|商品方案|序号|操作|价格|分类)$/.test(cleanTitle)) return;
    const key = `${cleanTitle}__${item.priceCny}`;
    if (!seen.has(key)) {
      seen.add(key);
      items.push({ ...item, rawTitle: cleanTitle });
    }
  };

  // 1. 先提取网页中的 JSON-LD 标准商品（若发卡站带 Schema.org Product 数据，精准度 100%）
  for (const ldItem of extractJsonLdProducts($, baseUrl)) {
    pushUnique(ldItem);
  }

  // 2. 扫描常见发卡网商品卡片、表格行与购买链接容器
  const cardSelectors = [
    "tr",
    "article.product",
    'article[class*="product"]',
    ".fan-card",
    ".goods-card",
    ".product-card",
    ".product-item",
    ".goods-item",
    ".shop-item",
    ".card-item",
    '[class*="product-card"]',
    '[class*="goods-card"]',
    '[class*="item-card"]',
    'a[href*="/buy/"]',
    'a[href*="/products/"]',
    'a[href*="/item/"]',
    'a[href*="/p/"]',
  ].join(", ");

  $(cardSelectors).each((_, el) => {
    const container = $(el);
    // 跳过嵌套过深的大容器（只处理单个商品级节点）
    if (container.find("tr, .goods-card, .product-card").length > 2) return;

    // 在相邻标签之间补空格后再提取文本，彻底防止 <td>¥720</td><td>1份起</td> 粘连变成 ¥7201！
    const rawText = (container.html() || "")
      .replace(/<\/(td|th|span|div|b|strong|p|a|h\d)>/gi, "</$1> ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!rawText || rawText.length < 6 || rawText.length > 700) return;

    const linkEl = container.is("a")
      ? container
      : container
          .find(
            'a[href*="/buy/"], a[href*="/product"], a[href*="/item/"], a[href*="/shop/"], a[href]'
          )
          .first();
    const href = linkEl.attr("href") || container.attr("href") || "";

    // 提取商品标题
    let titleCandidate = "";
    if (container.is("tr")) {
      titleCandidate =
        linkEl.text().trim() || container.find("td").first().text().trim();
    } else {
      titleCandidate =
        container
          .find(
            ".goods-title, .product-title, .product-name, .mcard-name, .card-title, .title, h3, h4, h5, h6, strong, b"
          )
          .first()
          .text()
          .trim() || linkEl.text().trim();
    }

    if (!titleCandidate || titleCandidate.length < 3) return;
    // 去掉标题里粘连的价格尾巴
    titleCandidate = titleCandidate.replace(/[¥￥]\s*\d+(?:\.\d{1,2})?.*$/, "").trim();
    if (titleCandidate.length < 3) return;

    // 提取人民币价格：支持 ¥110 / ￥ 146.30 / 110元 / 独角数卡 iconfont 价格类 .price
    const priceBoxText =
      container
        .find(".price, .goods-price, .product-price, .mcard-price, .subscription-monthly")
        .first()
        .text()
        .trim() || rawText;
    const priceMatch =
      priceBoxText.match(/[¥￥]\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/) ||
      rawText.match(/[¥￥]\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/) ||
      rawText.match(/(\d+(?:\.\d{1,2})?)\s*元/) ||
      (container.find(".price").length > 0
        ? priceBoxText.match(/(\d+(?:\.\d{1,2})?)/)
        : null);

    if (!priceMatch) return;
    const priceCny = parseFloat(priceMatch[1].replace(/,/g, ""));
    if (isNaN(priceCny) || priceCny <= 0 || priceCny > 50000) return;

    let stockCount: number | null = null;
    let inStock = true;

    if (/缺货|售罄|已售完|补货中|库存\s*[:：(（]?\s*0\b/.test(rawText)) {
      inStock = false;
      stockCount = 0;
    } else {
      const stockMatch =
        rawText.match(/库存\s*[:：(（]?\s*(\d+)/) ||
        rawText.match(/现货\s*(\d+)/);
      if (stockMatch) {
        stockCount = parseInt(stockMatch[1], 10);
        inStock = stockCount > 0;
      }
    }

    const deliveryType = /人工|代充|手动/.test(rawText)
      ? /自动/.test(rawText)
        ? "自动发货"
        : "人工发货"
      : "自动发货";

    pushUnique({
      rawTitle: titleCandidate,
      priceCny,
      inStock,
      stockCount,
      deliveryType,
      targetUrl: resolveUrl(href, baseUrl),
    });
  });

  return items;
}

/**
 * 通用前后端分离卡网 JSON 接口解析器（同时兼容 OnionVIP categories[].items[] 结构）
 */
export function parseShopJson(payload: unknown, baseUrl: string): RawScrapedItem[] {
  // 兼容 OnionVIP 等按 categories[].items[] 分组的目录 JSON
  if (
    payload &&
    typeof payload === "object" &&
    Array.isArray((payload as Record<string, unknown>).categories)
  ) {
    const cats = (payload as { categories: Array<Record<string, unknown>> }).categories;
    const catItems: RawScrapedItem[] = [];
    for (const cat of cats) {
      const arr = Array.isArray(cat.items) ? cat.items : [];
      for (const row of arr) {
        if (!row || typeof row !== "object") continue;
        const obj = row as Record<string, unknown>;
        const name = String(obj.name ?? obj.title ?? "").trim();
        if (!name) continue;
        const region = obj.region ? `[${String(obj.region).trim()}] ` : "";
        const rawPrice = obj.price_cny ?? obj.approx_cny ?? obj.price;
        const priceCny =
          typeof rawPrice === "number" ? rawPrice : parseFloat(String(rawPrice ?? ""));
        if (isNaN(priceCny) || priceCny <= 0) continue;
        const stockCount =
          typeof obj.stock === "number" && !isNaN(obj.stock) ? obj.stock : null;
        const inStock =
          obj.available !== false && (stockCount === null || stockCount > 0);
        catItems.push({
          rawTitle: `${region}${name}`.slice(0, 140),
          priceCny,
          inStock,
          stockCount,
          deliveryType: "自动发货",
          targetUrl: baseUrl,
        });
      }
    }
    if (catItems.length > 0) return catItems;
  }

  const list = extractArrayFromJson(payload);
  const items: RawScrapedItem[] = [];

  for (const row of list) {
    if (!row || typeof row !== "object") continue;
    const obj = row as Record<string, unknown>;

    const rawTitle = String(
      obj.title ?? obj.name ?? obj.goods_name ?? obj.goodsName ?? obj.product_name ?? ""
    ).trim();
    if (!rawTitle) continue;

    const rawPrice =
      obj.price ?? obj.sell_price ?? obj.actual_price ?? obj.goodsPrice ?? obj.amount;
    let priceCny = typeof rawPrice === "number" ? rawPrice : parseFloat(String(rawPrice ?? ""));
    if (obj.price_fen && typeof obj.price_fen === "number") {
      priceCny = Number((obj.price_fen / 100).toFixed(2));
    }
    if (isNaN(priceCny) || priceCny <= 0) continue;

    const rawStock =
      obj.stock ?? obj.stock_count ?? obj.in_stock_count ?? obj.card_count ?? obj.remain;
    const stockCount =
      rawStock !== undefined && rawStock !== null && !isNaN(Number(rawStock))
        ? Number(rawStock)
        : null;

    const statusFlag = obj.status ?? obj.in_stock ?? obj.is_sale;
    const inStock =
      stockCount !== null
        ? stockCount > 0
        : statusFlag !== false && statusFlag !== 0 && statusFlag !== "out_of_stock";

    const idOrUrl = obj.url ?? obj.link ?? obj.buy_url ?? (obj.id ? `/item/${obj.id}` : "");
    const targetUrl = resolveUrl(String(idOrUrl || ""), baseUrl);
    const deliveryType =
      obj.delivery_type === "manual" || /人工|手动/.test(rawTitle) ? "人工发货" : "自动发货";

    items.push({
      rawTitle,
      priceCny,
      inStock,
      stockCount,
      deliveryType,
      targetUrl,
    });
  }

  return items;
}

/**
 * Firecrawl 增强插件
 */
export async function scrapeWithFirecrawl(
  targetUrl: string,
  overrideKey?: string,
  overrideBaseUrl?: string
): Promise<{ items: RawScrapedItem[]; markdownPreview: string }> {
  const apiKey = overrideKey || process.env.FIRECRAWL_API_KEY || "";
  const firecrawlBase = (
    overrideBaseUrl ||
    process.env.FIRECRAWL_BASE_URL ||
    "https://api.firecrawl.dev"
  ).replace(/\/$/, "");

  if (firecrawlBase.includes("api.firecrawl.dev") && !apiKey) {
    throw new Error(
      "尚未配置 Firecrawl API Key。请在后台【联系方式修改 & 插件密钥】中填入 Firecrawl Key，或改选「智能自动识别」。"
    );
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const res = await fetch(`${firecrawlBase}/v1/scrape`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      url: targetUrl,
      formats: ["markdown", "html"],
      onlyMainContent: true,
    }),
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firecrawl 请求失败 (${res.status}): ${errText.slice(0, 180)}`);
  }

  const json = await res.json();
  const markdown: string = json?.data?.markdown || "";
  const html: string = json?.data?.html || "";

  let items = html ? parseDujiaokaHtml(html, targetUrl) : [];
  if (items.length === 0 && markdown) {
    items = parseMarkdownPriceLines(markdown, targetUrl);
  }

  return {
    items,
    markdownPreview: markdown.slice(0, 1200),
  };
}

export function parseMarkdownPriceLines(markdown: string, baseUrl: string): RawScrapedItem[] {
  const lines = markdown.split(/\r?\n/);
  const items: RawScrapedItem[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    const clean = line.replace(/[*#|`]/g, " ").replace(/\s+/g, " ").trim();
    if (clean.length < 6) continue;

    const priceMatch =
      clean.match(/[¥￥]\s*(\d+(?:\.\d{1,2})?)/) || clean.match(/(\d+(?:\.\d{1,2})?)\s*元/);
    if (!priceMatch) continue;

    const priceCny = parseFloat(priceMatch[1]);
    if (isNaN(priceCny) || priceCny <= 0 || priceCny > 50000) continue;

    const mdLink = line.match(/\[([^\]]{3,100})\]\(([^)]+)\)/);
    const rawTitle = mdLink
      ? mdLink[1].trim()
      : clean.replace(/[¥￥]\s*\d+(?:\.\d{1,2})?/, "").trim().slice(0, 100);

    if (!rawTitle || rawTitle.length < 3) continue;

    const targetUrl = mdLink ? resolveUrl(mdLink[2], baseUrl) : baseUrl;
    const inStock = !/缺货|售罄|已售完/.test(clean);
    const stockMatch = clean.match(/库存\s*[:：(（]?\s*(\d+)/);
    const stockCount = stockMatch ? parseInt(stockMatch[1], 10) : null;

    const key = `${rawTitle}__${priceCny}`;
    if (!seen.has(key)) {
      seen.add(key);
      items.push({
        rawTitle,
        priceCny,
        inStock,
        stockCount,
        deliveryType: /人工|代充/.test(clean) ? "人工发货" : "自动发货",
        targetUrl,
      });
    }
  }

  return items;
}

function extractArrayFromJson(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["data", "list", "goods", "items", "products", "rows"]) {
      const val = obj[key];
      if (Array.isArray(val)) return val;
      if (val && typeof val === "object") {
        const nested = extractArrayFromJson(val);
        if (nested.length > 0) return nested;
      }
    }
  }
  return [];
}

/**
 * 鲸商城PRO / 链动小铺系列 SPA 店铺原生接口适配器（支持 wzyp.cn/shop/*、catfk.com/shop/* 等所有同架构发卡平台）
 */
export async function tryFetchJingShopPro(scrapeUrl: string): Promise<RawScrapedItem[]> {
  const match = scrapeUrl.match(/^(https?:\/\/[^/]+)\/shop\/([A-Za-z0-9_-]+)/i);
  if (!match) return [];
  const [, origin, token] = match;
  const items: RawScrapedItem[] = [];
  const seen = new Set<string>();

  for (const goodsType of ["card", "equity"]) {
    for (let page = 1; page <= 3; page++) {
      try {
        const res = await fetch(`${origin}/shopApi/Shop/goodsList`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
          },
          body: JSON.stringify({ token, goods_type: goodsType, page }),
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) break;
        const json = await res.json();
        if (json?.code !== 1 || !Array.isArray(json?.data?.list)) break;

        const list: Array<Record<string, unknown>> = json.data.list;
        if (list.length === 0) break;

        for (const row of list) {
          const rawTitle = String(row.name || "").trim();
          const priceCny = Number(row.price);
          if (!rawTitle || isNaN(priceCny) || priceCny <= 0) continue;

          const ext = (row.extend as Record<string, unknown> | undefined) || {};
          const stockCount =
            typeof ext.stock_count === "number" ? ext.stock_count : null;
          const inStock = stockCount !== null ? stockCount > 0 : true;
          const targetUrl = String(
            row.link || (row.goods_key ? `${origin}/item/${row.goods_key}` : scrapeUrl)
          );
          const deliveryType = ext.send_order === 1 ? "人工发货" : "自动发货";

          const key = `${rawTitle}__${priceCny}`;
          if (!seen.has(key)) {
            seen.add(key);
            items.push({
              rawTitle: rawTitle.slice(0, 140),
              priceCny,
              inStock,
              stockCount,
              deliveryType,
              targetUrl,
            });
          }
        }

        const total = Number(json?.data?.total || 0);
        if (list.length < 20 || page * 20 >= total) break;
      } catch {
        break;
      }
    }
  }

  return items;
}

/**
 * 16688 商城系列 SPA 店铺原生接口适配器（支持 16688.com.cn/shop/*、16688.store/shop/*）
 */
export async function tryFetch16688Shop(scrapeUrl: string): Promise<RawScrapedItem[]> {
  const match = scrapeUrl.match(/^(https?:\/\/[^/]+)\/shop\/([A-Za-z0-9_-]+)/i);
  if (!match) return [];
  const [, origin, shopNo] = match;
  const items: RawScrapedItem[] = [];

  try {
    const res = await fetch(`${origin}/shopApi/goods/list`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
      body: JSON.stringify({ shop_no: shopNo, page: 1, limit: 100 }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const json = await res.json();
    const list: Array<Record<string, unknown>> = Array.isArray(json?.data?.list)
      ? json.data.list
      : [];

    for (const row of list) {
      const rawTitle = String(row.name || "").trim();
      const priceCny = Number(row.price);
      if (!rawTitle || isNaN(priceCny) || priceCny <= 0) continue;

      const stockCount =
        typeof row.stock_available_quantity === "number"
          ? row.stock_available_quantity
          : null;
      const inStock =
        row.stock_available_status !== "out" &&
        (stockCount === null || stockCount > 0);
      const deliveryType = row.delivery_method === 2 ? "人工发货" : "自动发货";

      items.push({
        rawTitle: rawTitle.slice(0, 140),
        priceCny,
        inStock,
        stockCount,
        deliveryType,
        targetUrl: scrapeUrl,
      });
    }
  } catch {
    // 非 16688 架构站点
  }

  return items;
}

/**
 * OnionVIP 等带 /api/catalog 公开目录的自助站自动探测
 */
export async function tryFetchPublicCatalogJson(siteOrigin: string): Promise<RawScrapedItem[]> {
  try {
    const res = await fetch(`${siteOrigin}/api/catalog`, {
      headers: {
        Accept: "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("json")) return [];
    const json = await res.json();
    return parseShopJson(json, siteOrigin);
  } catch {
    return [];
  }
}

function resolveUrl(href: string, baseUrl: string): string {
  if (!href) return baseUrl;
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return baseUrl;
  }
}
