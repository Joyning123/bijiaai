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

// 严禁入库的推广软文、同行发卡网与第三方中转引流黑名单关键词
const AD_SPAM_BLACKLIST = [
  "[推广]",
  "【推广】",
  "推广]",
  "[交易]",
  "[二手]",
  "源头放货",
  "发卡",
  "中转站",
  "api中转",
  "api 聚合",
  "回帖送",
  "进群领",
  "送鸡蛋",
  "抽奖",
  "拼车",
  "合租",
  "代充",
  "成品号",
  "优惠码",
  "返利",
  "邀请码",
  "1password",
];

// 通用社区/科技源必须命中真实 AI 核心词才允许入库，彻底杜绝无关水帖
const AI_RELEVANCE_REGEX =
  /\b(ai|llm|gpt|chatgpt|openai|claude|anthropic|gemini|deepmind|deepseek|cursor|windsurf|copilot|codex|grok|xai|perplexity|midjourney|sora|qwen|agent|mcp|vllm|ollama|huggingface|nvidia|transformer)\b|人工智能|大模型|智能体|算力|推理模型|豆包|通义千问|智谱|月之暗面|机器学习|深度学习/i;

function isSpamOrOffTopicRssItem(title: string, summary: string): boolean {
  const combined = `${title} ${summary}`.toLowerCase();
  if (AD_SPAM_BLACKLIST.some((kw) => combined.includes(kw.toLowerCase()))) {
    return true;
  }
  // 标题直接带野生域名推广（如 xxx.vip / xxx.shop / xxx.top / xxx.xyz）一律拦截
  if (/\b[a-z0-9-]+\.(vip|shop|xyz|top|store|cfd|click|fun)\b/i.test(title)) {
    return true;
  }
  if (!AI_RELEVANCE_REGEX.test(combined)) {
    return true;
  }
  return false;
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

        if (title && link && !isSpamOrOffTopicRssItem(title, cleanSummary)) {
          // 去掉 V2EX 等社区标题前缀的方括号节点噪音（保留干净标题利好 SEO）
          const cleanTitle = title.replace(/^\[[^\]]{1,10}\]\s*/g, "").trim();
          if (cleanTitle.length >= 6) {
            entries.push({
              title: cleanTitle,
              link,
              summary: cleanSummary || `来自 ${feed.name} 的最新 AI 资讯动态。`,
              pubDate,
            });
          }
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

### 站内订阅底价与开发者 API 成本参考

- **订阅比价**：如需体验相关模型订阅，可在右侧查看本站 16688 / 链动平台担保店实时去噪对比的 **${
          matchedProd ? matchedProd.name : "主流 AI 会员"
        }** 全网现货最低价；
- **开发者 API 直连**：高频调用 Claude Code / Cursor / GPT / Gemini 接口可前往本站【API 中转】榜首查看严选低倍率企业通道 **TTKey (https://ttkey.si)**；
- **闲置账号回血**：闲置豆包账号扫码出租或 Claude Max 额度变现可前往【跑付收量】板块核对今日行情。`;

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
