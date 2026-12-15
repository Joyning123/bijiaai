import { prisma } from "../src/lib/prisma";
import { collectAndSaveSource } from "../src/lib/collectors";
import {
  generateDailyPriceReport,
  pushAllUrlsToIndexNow,
} from "../src/lib/collectors/auto-operator";

const NEW_REAL_SHOPS: Array<{
  name: string;
  baseUrl: string;
  scrapeUrl: string;
  adapterType: string;
  merchantContact: string;
}> = [
  // 1. 后台真实入驻提交的商家（过审收录）
  {
    name: "洋葱AI会员店 (onionvip.com)",
    baseUrl: "https://onionvip.com",
    scrapeUrl: "https://onionvip.com",
    adapterType: "auto",
    merchantContact: "TG: @onionyc",
  },
  {
    name: "蟹老板AI小店 (wzyp.cn)",
    baseUrl: "https://wzyp.cn/shop/6VGUKLC8",
    scrapeUrl: "https://wzyp.cn/shop/6VGUKLC8",
    adapterType: "auto",
    merchantContact: "QQ: 992309657",
  },
  {
    name: "蟹老板 16688 旗舰店",
    baseUrl: "https://www.16688.com.cn/shop/XIELAOBAN",
    scrapeUrl: "https://www.16688.com.cn/shop/XIELAOBAN",
    adapterType: "auto",
    merchantContact: "QQ: 992309657",
  },

  // 2. 全网实测在线有货的 19 家真实 AI 发卡店铺
  {
    name: "AI账号乐园 (链动严选店)",
    baseUrl: "https://wzyp.cn/shop/SB9T68JP",
    scrapeUrl: "https://wzyp.cn/shop/SB9T68JP",
    adapterType: "auto",
    merchantContact: "店铺右侧在线平台担保客服",
  },
  {
    name: "AI大白杂货铺",
    baseUrl: "https://wzyp.cn/shop/8DIP9WDR",
    scrapeUrl: "https://wzyp.cn/shop/8DIP9WDR",
    adapterType: "auto",
    merchantContact: "链动小铺在线客服",
  },
  {
    name: "AI源头低价对接店",
    baseUrl: "https://wzyp.cn/shop/G062JE24",
    scrapeUrl: "https://wzyp.cn/shop/G062JE24",
    adapterType: "auto",
    merchantContact: "链动小铺在线客服",
  },
  {
    name: "小久AI数字小铺",
    baseUrl: "https://wzyp.cn/shop/xiaojiuban",
    scrapeUrl: "https://wzyp.cn/shop/xiaojiuban",
    adapterType: "auto",
    merchantContact: "链动小铺在线客服",
  },
  {
    name: "大娃AI自助发卡店",
    baseUrl: "https://wzyp.cn/shop/dawa",
    scrapeUrl: "https://wzyp.cn/shop/dawa",
    adapterType: "auto",
    merchantContact: "链动小铺在线客服",
  },
  {
    name: "哈哈的AI杂货铺",
    baseUrl: "https://wzyp.cn/shop/22DHYNNV",
    scrapeUrl: "https://wzyp.cn/shop/22DHYNNV",
    adapterType: "auto",
    merchantContact: "链动小铺在线客服",
  },
  {
    name: "直连AI会员专营店",
    baseUrl: "https://wzyp.cn/shop/3GYP7PKO",
    scrapeUrl: "https://wzyp.cn/shop/3GYP7PKO",
    adapterType: "auto",
    merchantContact: "链动小铺在线客服",
  },
  {
    name: "纵享丝滑AI补给店",
    baseUrl: "https://wzyp.cn/shop/HXQPGZR0",
    scrapeUrl: "https://wzyp.cn/shop/HXQPGZR0",
    adapterType: "auto",
    merchantContact: "链动小铺在线客服",
  },
  {
    name: "青桔AI小铺",
    baseUrl: "https://wzyp.cn/shop/Jotaro",
    scrapeUrl: "https://wzyp.cn/shop/Jotaro",
    adapterType: "auto",
    merchantContact: "链动小铺在线客服",
  },
  {
    name: "AI成品号源头商",
    baseUrl: "https://wzyp.cn/shop/Q2YEGWM9",
    scrapeUrl: "https://wzyp.cn/shop/Q2YEGWM9",
    adapterType: "auto",
    merchantContact: "链动小铺在线客服",
  },
  {
    name: "9370数字AI小铺",
    baseUrl: "https://wzyp.cn/shop/VK756DIH",
    scrapeUrl: "https://wzyp.cn/shop/VK756DIH",
    adapterType: "auto",
    merchantContact: "链动小铺在线客服",
  },
  {
    name: "坏小子AI发卡店 (猫卡平台)",
    baseUrl: "https://catfk.com/shop/657X9RZT",
    scrapeUrl: "https://catfk.com/shop/657X9RZT",
    adapterType: "auto",
    merchantContact: "猫卡平台担保客服",
  },
  {
    name: "猫卡AI精选小铺",
    baseUrl: "https://catfk.com/shop/YIXOQD2E",
    scrapeUrl: "https://catfk.com/shop/YIXOQD2E",
    adapterType: "auto",
    merchantContact: "猫卡平台担保客服",
  },
  {
    name: "哈哈哈的AI云小店",
    baseUrl: "https://catfk.com/shop/Yujia",
    scrapeUrl: "https://catfk.com/shop/Yujia",
    adapterType: "auto",
    merchantContact: "猫卡平台担保客服",
  },
  {
    name: "小久 16688 旗舰店",
    baseUrl: "https://www.16688.com.cn/shop/XIAOJIU",
    scrapeUrl: "https://www.16688.com.cn/shop/XIAOJIU",
    adapterType: "auto",
    merchantContact: "16688 平台在线客服",
  },
  {
    name: "月饼科技社 (ybkjs.top)",
    baseUrl: "https://fk1.ybkjs.top",
    scrapeUrl: "https://fk1.ybkjs.top/",
    adapterType: "auto",
    merchantContact: "站内24H自动发卡客服",
  },
  {
    name: "XZZ AI 会员补给站 (xzzai.vip)",
    baseUrl: "https://www.xzzai.vip",
    scrapeUrl: "https://www.xzzai.vip/",
    adapterType: "auto",
    merchantContact: "站内在线客服",
  },
  {
    name: "多多AI市集 (duoduoai.pro)",
    baseUrl: "https://duoduoai.pro",
    scrapeUrl: "https://duoduoai.pro/",
    adapterType: "auto",
    merchantContact: "站内在线客服",
  },
  {
    name: "贝贝AI会员商城 (bei-bei.shop)",
    baseUrl: "https://bei-bei.shop",
    scrapeUrl: "https://bei-bei.shop/",
    adapterType: "auto",
    merchantContact: "站内自助充值客服",
  },
];

const KEYWORD_ENRICHMENTS: Record<string, string> = {
  "gemini-pro-year":
    "gemini pro, google ai pro, 反重力, antigravity, gemini三个月, gemini一年, gemini年卡, gemini月卡, gemini成品, gemini代充, gemini会员, gemini 3.1pro, gemini 2.5",
  "gemini-ultra-month":
    "gemini ultra, gemini ai ultra, gemini ulrta, google ultra, 20tb, 30tb",
  "claude-max-month":
    "claude max, max5x, max20x, max 5x, max 20x, claude 5x, claude 20x, claude 100刀, claude 200刀",
  "claude-pro-month":
    "claude pro, claude会员, claude 20刀, claude老号, claude成品, claude代充, claude独享, claude直充",
  "chatgpt-plus-month":
    "chatgpt plus, gpt plus, g plus, plus代充, plus 代充, plus直充, plus成品, plus成品号, 手搓 plus, 半价 plus, plus已接码, chatgpt go, 10x team, chatgpt team, gpt team",
  "chatgpt-pro-month":
    "chatgpt pro, gpt pro, codex pro, pro 5x, pro 20x, pro 100, pro 200, pro 500, plus升pro",
  "cursor-pro-month":
    "cursor pro, cursorpro, cursor官网, cursor独享, cursor月卡, cursor成品, kiro promax",
  "supergrok-month":
    "supergrok, super grok, grok plus, grok premium, grok 会员, grok会员, grok pro, grok代充, grok成品",
  "perplexity-pro-year": "perplexity, pplx",
  "midjourney-month": "midjourney, mj会员, mj代充, mj独享, mj拼车",
  "github-copilot-year": "github copilot, copilot pro, copilot年卡, copilot学生",
  "windsurf-pro-month": "windsurf, codeium",
};

async function main() {
  // 1. 审批所有 pending 的后台提交记录
  const pendingSubs = await prisma.submission.findMany({
    where: { status: "pending" },
  });
  for (const sub of pendingSubs) {
    await prisma.submission.update({
      where: { id: sub.id },
      data: { status: "approved" },
    });
    console.log(`Approved submission: ${sub.shopName} (${sub.shopUrl})`);
  }

  // 2. 移除早期带 .example.com 的演示基准源（全面切换为 100% 真实在营店铺）
  const demoSources = await prisma.source.findMany({
    where: { scrapeUrl: { contains: ".example.com" } },
  });
  for (const ds of demoSources) {
    await prisma.offer.deleteMany({ where: { sourceId: ds.id } });
    await prisma.source.delete({ where: { id: ds.id } });
    console.log(`Removed old demo source: ${ds.name}`);
  }

  // 3. 升级 12 个标准 SKU 的关键词覆盖率
  for (const [slug, kws] of Object.entries(KEYWORD_ENRICHMENTS)) {
    await prisma.product
      .update({
        where: { slug },
        data: { keywords: kws },
      })
      .catch(() => null);
  }

  // 4. 幂等新增全部经过实测的真实发卡店铺
  const existingSources = await prisma.source.findMany();
  const existingUrls = new Set(
    existingSources.map((s) => s.scrapeUrl.replace(/\/$/, "").toLowerCase())
  );

  let addedShops = 0;
  for (const shop of NEW_REAL_SHOPS) {
    const norm = shop.scrapeUrl.replace(/\/$/, "").toLowerCase();
    if (existingUrls.has(norm)) continue;
    await prisma.source.create({
      data: {
        name: shop.name,
        baseUrl: shop.baseUrl,
        scrapeUrl: shop.scrapeUrl,
        adapterType: shop.adapterType,
        merchantContact: shop.merchantContact,
        enabled: true,
      },
    });
    existingUrls.add(norm);
    addedShops++;
    console.log(`Added real shop: ${shop.name} -> ${shop.scrapeUrl}`);
  }

  // 5. 对全库所有启用的真实店铺跑一遍实时采集
  const allSources = await prisma.source.findMany({ where: { enabled: true } });
  let okShops = 0;
  let totalItems = 0;

  for (const src of allSources) {
    try {
      const res = await collectAndSaveSource(src.id);
      okShops++;
      totalItems += res.updatedCount;
      console.log(`  [OK] ${src.name}: ${res.updatedCount} offers`);
    } catch (e) {
      console.log(
        `  [WARN] ${src.name}: ${e instanceof Error ? e.message : String(e)}`
      );
    }
  }

  const [totalOffersDb, matchedOffersDb, inStockMatchedDb] = await Promise.all([
    prisma.offer.count(),
    prisma.offer.count({ where: { productId: { not: null } } }),
    prisma.offer.count({
      where: { productId: { not: null }, inStock: true, isBait: false },
    }),
  ]);

  console.log(
    `COLLECTION SUMMARY: addedShops=${addedShops} | activeShops=${okShops}/${allSources.length} | totalOffers=${totalOffersDb} | matchedToSku=${matchedOffersDb} | validInStock=${inStockMatchedDb}`
  );

  // 6. 刷新今日 SEO 底价日报并双通道推送搜索引擎
  const rep = await generateDailyPriceReport();
  const seo = await pushAllUrlsToIndexNow();
  console.log(`SEO SUMMARY: report=${rep.slug} | pushed=${seo.pushedCount} | ${seo.detail}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
