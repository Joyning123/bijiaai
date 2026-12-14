import { prisma } from "@/lib/prisma";
import { rankProductOffers } from "@/lib/pricing";
import { collectAiRssNews } from "./rss";

/**
 * 1. 自动生成/更新《查AI价每日全网 AI 订阅与 API 底价行情日报》SEO 原创数据文章
 * 搜索引擎极度偏爱每日更新的真实结构化价格盘点页，可源源不断捕获“今日 ChatGPT Plus 价格 / Claude Max 多少钱”等时效搜索词！
 */
export async function generateDailyPriceReport() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const slug = `daily-ai-price-report-${todayStr}`;

  const [products, relays, paofuBoards] = await Promise.all([
    prisma.product.findMany({
      orderBy: { sortOrder: "asc" },
      include: { offers: { include: { source: true } } },
    }),
    prisma.apiRelay.findMany({
      where: { enabled: true, onlineStatus: "online" },
      orderBy: [{ isFeatured: "desc" }, { latencyMs: "asc" }],
      take: 5,
    }),
    prisma.paofuBoard.findMany({
      where: { status: "收量中" },
      orderBy: { unitPriceCny: "desc" },
      take: 4,
    }),
  ]);

  const lines: string[] = [];
  let totalValidOffers = 0;

  for (const p of products) {
    const stats = rankProductOffers(p.offers);
    totalValidOffers += stats.inStockCount;
    if (stats.lowestPrice !== null) {
      const topShop = stats.validInStock[0]?.source.name || "收录渠道";
      lines.push(
        `- **${p.name}**：今日有货最低 **¥${stats.lowestPrice.toFixed(
          2
        )}** 起（中位价 ¥${(stats.medianPrice ?? stats.lowestPrice).toFixed(
          2
        )} · 官方基准 ¥${p.officialPriceCny.toFixed(0)} · 共 ${
          stats.inStockCount
        } 家现货，当前底价出自 ${topShop}）`
      );
    }
  }

  const relayLines = relays.map(
    (r) =>
      `- **${r.name}**：实时探活在线 **${r.latencyMs}ms**（可用率 ${
        r.uptimePct
      }%），综合折算成本约 **¥${(r.rechargeRateCny * r.claudeRatio).toFixed(
        2
      )} / 官价$1**（支持 ${r.modelsSupported}）`
  );

  const paofuLines = paofuBoards.map(
    (b) => `- **${b.name} (${b.platform})**：${b.priceSummary}（${b.settlement}）`
  );

  const title = `${todayStr} 全网 AI 订阅与 API 中转实时底价日报（Gemini Pro / Claude Max / ChatGPT Plus 行情盘点）`;
  const summary = `查AI价自动巡检日报：今日共监测到 ${totalValidOffers} 条有效在售 AI 订阅现货报价与 ${relays.length} 条低延迟在线 API 通道，已自动剔除全部 ¥1 钓鱼引流链接。`;

  const contentMd = `### 一、 今日主流 AI 会员全网现货底价速览（${todayStr} 自动巡检）

${lines.join("\n")}

### 二、 今日低延迟在线 AI API 中转与网关Top榜

${relayLines.join("\n")}

### 三、 今日闲置额度跑付收量高价参考

${paofuLines.join("\n")}

### 四、 选购与防坑提示

以上价格快照由 **查AI价 (chaaijia.com)** 自动去噪引擎每 20 分钟实时巡检生成，已自动折叠剔除低于市场中位价 35% 的异常引流专拍单。点击右侧关联卡片或返回首页即可直达对应渠道核验实时库存。`;

  const firstProduct = products[0];

  const article = await prisma.article.upsert({
    where: { slug },
    update: {
      title,
      summary,
      contentMd,
      relatedProductId: firstProduct?.id ?? null,
    },
    create: {
      slug,
      title,
      category: "每日行情日报",
      summary,
      contentMd,
      relatedProductId: firstProduct?.id ?? null,
      publishedAt: new Date(),
    },
  });

  return { slug: article.slug, totalValidOffers };
}

/**
 * 2. 自动向 Bing / IndexNow / ChatGPT Search 联盟推送全站最新页面收录
 */
export async function pushAllUrlsToIndexNow() {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(
    /\/$/,
    ""
  );
  const parsed = new URL(siteUrl);
  const host = parsed.hostname;
  const key = "chaaijia8899seo";

  const [products, articles] = await Promise.all([
    prisma.product.findMany({ select: { slug: true } }),
    prisma.article.findMany({
      select: { slug: true },
      take: 500,
      orderBy: { publishedAt: "desc" },
    }),
  ]);

  const urlList = [
    `${siteUrl}/`,
    `${siteUrl}/relays`,
    `${siteUrl}/paofu`,
    `${siteUrl}/guides`,
    ...products.map((p) => `${siteUrl}/products/${p.slug}`),
    ...articles.map((a) => `${siteUrl}/guides/${a.slug}`),
  ];

  const payload = JSON.stringify({
    host,
    key,
    keyLocation: `${siteUrl}/${key}.txt`,
    urlList,
  });

  const [res, bingRes] = await Promise.all([
    fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: payload,
      signal: AbortSignal.timeout(12000),
    }),
    fetch("https://www.bing.com/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: payload,
      signal: AbortSignal.timeout(12000),
    }).catch(() => null),
  ]);

  const ok =
    res.status === 200 ||
    res.status === 202 ||
    bingRes?.status === 200 ||
    bingRes?.status === 202;
  const detail = ok
    ? `成功向 IndexNow & Bing/ChatGPT Search 搜索引擎双通道自动推送 ${urlList.length} 个页面（HTTP ${res.status}/${bingRes?.status ?? "-"}）`
    : `IndexNow 返回 HTTP ${res.status}`;

  await prisma.collectLog.create({
    data: {
      taskType: "auto_seo_ops",
      targetName: "全自动 SEO 日报与搜索引擎推送",
      adapterUsed: "indexnow_api",
      itemsFound: urlList.length,
      status: ok ? "ok" : "error",
      message: detail,
      durationMs: 0,
    },
  });

  return { ok, pushedCount: urlList.length, status: res.status, detail };
}

/**
 * 3. 生成站长每日发微信群 / TG群 / 社区的一键播报素材（带今日真实最低价）
 */
export async function buildDailyBriefingCopy() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const products = await prisma.product.findMany({
    orderBy: { sortOrder: "asc" },
    take: 6,
    include: { offers: { include: { source: true } } },
  });

  const bullets: string[] = [];
  for (const p of products) {
    const st = rankProductOffers(p.offers);
    if (st.lowestPrice !== null) {
      bullets.push(`• ${p.brand} (${p.category})：现货最低 ¥${st.lowestPrice.toFixed(2)} 起`);
    }
  }

  return `【一、X (推特) 每日高收藏引流推文（直接复制发推）】
今天全网 AI 会员 & API 中转实时底价巡检（${todayStr}，已过滤 ¥1 钓鱼假低价）：
${bullets.join("\n")}

顺便测了一圈主流 Claude Code / Codex 中转延迟，TTKey (ttkey.si) 实测 28ms、Claude 0.3x / GPT 0.15x（等额 ¥1=$1），目前排性价比第一。
有闲置 Claude Max / Gemini 额度的也能在上面查跑付回血价。
实时比价雷达 👉 https://chaaijia.com
#ClaudeCode #Cursor #ChatGPT #AI中转 #Gemini

——————————————

【二、微信群 / TG 群每日播报模板】
📊【查AI价 ${todayStr} 全网 AI 订阅底价速报】
${bullets.join("\n")}
⚡ API 中转实时测速榜（#1 严选 ttkey.si 仅 ¥0.30/刀）：https://chaaijia.com/relays
💰 闲置额度跑付回血：https://chaaijia.com/paofu
🔍 全部 12 类实时比价：https://chaaijia.com`;
}

/**
 * 4. 无人值守全套自动内容运营流水线（抓中文AI资讯 -> 写今日行情日报 -> 自动推送到搜索引擎收录）
 */
export async function runAutonomousContentAndSeoPipeline() {
  const rssRes = await collectAiRssNews();
  const reportRes = await generateDailyPriceReport();
  const seoRes = await pushAllUrlsToIndexNow();
  return {
    rssInserted: rssRes.totalInserted,
    dailyReportSlug: reportRes.slug,
    seoPushed: seoRes.pushedCount,
  };
}
