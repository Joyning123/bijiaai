import * as cheerio from "cheerio";
import { prisma } from "@/lib/prisma";

function slugifyTitle(title: string): string {
  const ascii = title
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${ascii || "ai-news"}-${suffix}`;
}

/**
 * 从数据库 RssFeed 表读取站长配置的所有启用 RSS 源并抓取最新 AI 资讯
 */
export async function collectAiRssNews(customFeedUrl?: string) {
  const start = Date.now();
  const dbFeeds = await prisma.rssFeed.findMany({ where: { enabled: true } });

  const feeds = customFeedUrl
    ? [{ id: null as string | null, name: "临时测试 RSS 源", url: customFeedUrl, category: "海外AI快讯" }]
    : dbFeeds.map((f) => ({ id: f.id, name: f.name, url: f.url, category: f.category }));

  const products = await prisma.product.findMany();
  let totalInserted = 0;
  const errors: string[] = [];

  for (const feed of feeds) {
    const t0 = Date.now();
    try {
      const res = await fetch(feed.url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; AIRadarNewsBot/1.0)",
          Accept: "application/rss+xml, application/xml, text/xml, */*",
        },
        signal: AbortSignal.timeout(12000),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const xml = await res.text();
      const $ = cheerio.load(xml, { xmlMode: true });

      const entries: Array<{
        title: string;
        link: string;
        summary: string;
        pubDate: Date;
      }> = [];

      $("item, entry").each((_, el) => {
        if (entries.length >= 6) return;
        const node = $(el);
        const title = node.find("title").first().text().replace(/\s+/g, " ").trim();
        const link =
          node.find("link").first().attr("href") ||
          node.find("link").first().text().trim() ||
          "";
        const rawDesc =
          node.find("description").first().text() ||
          node.find("summary").first().text() ||
          node.find("content").first().text() ||
          "";
        const cleanSummary = cheerio
          .load(rawDesc)
          .text()
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 220);

        const dateText =
          node.find("pubDate").first().text() ||
          node.find("published").first().text() ||
          node.find("updated").first().text();
        const parsedDate = dateText ? new Date(dateText) : new Date();
        const pubDate = isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

        if (title && link) {
          entries.push({
            title,
            link,
            summary: cleanSummary || `来自 ${feed.name} 的最新 AI 资讯动态。`,
            pubDate,
          });
        }
      });

      let feedInserted = 0;
      for (const item of entries) {
        const exists = await prisma.article.findFirst({
          where: { sourceUrl: item.link },
        });
        if (exists) continue;

        const lowerText = `${item.title} ${item.summary}`.toLowerCase();
        let matchedProd = products.find((p) =>
          lowerText.includes(p.brand.toLowerCase())
        );
        if (!matchedProd && /openai|gpt|codex|o3|o4/.test(lowerText)) {
          matchedProd = products.find((p) => p.brand === "ChatGPT");
        }
        if (!matchedProd && /anthropic|sonnet|opus/.test(lowerText)) {
          matchedProd = products.find((p) => p.brand === "Claude");
        }
        if (!matchedProd && /google|deepmind|antigravity/.test(lowerText)) {
          matchedProd = products.find((p) => p.brand === "Gemini");
        }
        if (!matchedProd && products.length > 0) {
          matchedProd = products[0];
        }

        const contentMd = `### 快讯摘要（来源：${feed.name}）

${item.summary}

### 原文链接与站内订阅底价参考

- **资讯原文出处**：${item.link}
- **获取成本对照**：如需体验相关模型订阅，可在右侧查看本站自动去噪对比的 **${
          matchedProd ? matchedProd.name : "主流 AI 会员"
        }** 全网现货最低价，或前往【跑付收量】板块核对闲置额度回收行情。`;

        await prisma.article.create({
          data: {
            slug: slugifyTitle(item.title),
            title: item.title,
            category: feed.category || "海外AI快讯",
            summary: item.summary,
            contentMd,
            sourceUrl: item.link,
            relatedProductId: matchedProd?.id ?? null,
            publishedAt: item.pubDate,
          },
        });

        feedInserted++;
        totalInserted++;
      }

      if (feed.id) {
        await prisma.rssFeed.update({
          where: { id: feed.id },
          data: { lastCollectedAt: new Date() },
        });
      }

      await prisma.collectLog.create({
        data: {
          taskType: "ai_rss_news",
          targetName: feed.name,
          adapterUsed: "rss_xml",
          itemsFound: entries.length,
          baitCount: 0,
          status: "ok",
          message: `解析 ${entries.length} 条动态，新增入库 ${feedInserted} 篇资讯`,
          durationMs: Date.now() - t0,
        },
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      errors.push(`${feed.name}: ${errMsg}`);
      await prisma.collectLog.create({
        data: {
          taskType: "ai_rss_news",
          targetName: feed.name,
          adapterUsed: "rss_xml",
          itemsFound: 0,
          status: "error",
          message: `RSS 抓取失败: ${errMsg.slice(0, 180)}`,
          durationMs: Date.now() - t0,
        },
      });
    }
  }

  return {
    totalInserted,
    errors,
    durationMs: Date.now() - start,
  };
}
