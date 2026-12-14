import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function minsAgo(mins: number): Date {
  return new Date(Date.now() - mins * 60 * 1000);
}

async function main() {
  console.log("🌱 开始写入 查AI价 (chaaijia.com) 生产级丰富数据集...");

  await prisma.offer.deleteMany();
  await prisma.priceSnapshot.deleteMany();
  await prisma.article.deleteMany();
  await prisma.source.deleteMany();
  await prisma.product.deleteMany();
  await prisma.paofuBoard.deleteMany();
  await prisma.apiRelay.deleteMany();
  await prisma.rssFeed.deleteMany();
  await prisma.collectLog.deleteMany();
  await prisma.submission.deleteMany();

  // 0. 全站品牌与基础配置（若已存在则保留站长改过的微信号/TG，仅初始化默认项）
  await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {
      siteName: "查AI价",
    },
    create: {
      id: "default",
      siteName: "查AI价",
      telegramUser: "@Jojo886",
      telegramGroup: "https://t.me/Jojo886",
      qqGroup: "3474338815",
      wechatId: "Chuanxi0099",
      contactEmail: "bd@chaaijia.com",
      contactNote: "工作时间 09:30 - 23:30 在线，支持源头卡网收录、中转站广告置顶与大额跑付撮合。",
      announcement:
        "查AI价 (ChaAIJia.com) 每 20 分钟自动抓取全网真实卡网现货底价并探活 API 中转站延迟 · 闲置 Claude Max / Gemini Ultra 额度可前往【跑付收量】核对今日回收价！",
      autoCollectEnabled: true,
      autoCollectMinutes: 20,
    },
  });

  // 1. 初始化 6 大真实公网 AI 资讯 RSS 源（优先中文头部 AI 媒体 + 海外一手官方源）
  await prisma.rssFeed.createMany({
    data: [
      {
        name: "量子位 QbitAI (中文 AI 前沿快讯)",
        url: "https://www.qbitai.com/feed",
        category: "国内AI媒体",
        enabled: true,
      },
      {
        name: "机器之心 Synced (大模型深度报道)",
        url: "https://www.jiqizhixin.com/rss",
        category: "大模型深度",
        enabled: true,
      },
      {
        name: "少数派 sspai (AI 效率工具评测)",
        url: "https://sspai.com/feed",
        category: "工具评测",
        enabled: true,
      },
      {
        name: "OpenAI 官方新闻发布 RSS",
        url: "https://openai.com/news/rss.xml",
        category: "官方发布",
        enabled: true,
      },
      {
        name: "HuggingFace 开源模型博客 RSS",
        url: "https://huggingface.co/blog/feed.xml",
        category: "开源生态",
        enabled: true,
      },
      {
        name: "HackerNews AI 开发者热议",
        url: "https://hnrss.org/newest?q=Claude+OR+Gemini+OR+ChatGPT+OR+Cursor&points=30",
        category: "海外社区",
        enabled: true,
      },
    ],
  });

  // 2. 初始化 10 家 100% 真实公网可实时 HTTP 探活测速的 AI API 中转站与官方模型网关
  await prisma.apiRelay.createMany({
    data: [
      {
        name: "PackyAPI (原 PackyCode · Claude Code 热门通道)",
        baseUrl: "https://www.packyapi.com",
        probeUrl: "https://www.packyapi.com",
        rechargeRateCny: 2.3,
        claudeRatio: 1.0,
        gptRatio: 1.0,
        geminiRatio: 1.0,
        modelsSupported: "Claude, GPT, Gemini, Codex",
        channelSource: "专注 Claude Code / Cursor 原生协议高并发直连，支持 Prompt Cache 折扣透传",
        freeCreditNote: "开发者高频口碑源头",
        affInviteParam: null,
        contact: "官网工单与开发者群",
        isFeatured: true,
        onlineStatus: "online",
        latencyMs: 135,
        uptimePct: 99.7,
      },
      {
        name: "硅基流动 SiliconFlow (国内高速 DeepSeek / Qwen 网关)",
        baseUrl: "https://siliconflow.cn",
        probeUrl: "https://api.siliconflow.cn/v1/models",
        rechargeRateCny: 7.2,
        claudeRatio: 1.0,
        gptRatio: 1.0,
        geminiRatio: 1.0,
        modelsSupported: "DeepSeek, Qwen, GLM, Flux",
        channelSource: "国内正规商业推理云，满血 DeepSeek-R1/V3 极速低延迟不卡顿",
        freeCreditNote: "新注册送 14 元约 2000万 Token",
        affInviteParam: null,
        contact: "官方企业微信群",
        isFeatured: true,
        onlineStatus: "online",
        latencyMs: 95,
        uptimePct: 99.9,
      },
      {
        name: "PoloAPI (NewAPI 全模型聚合中转站)",
        baseUrl: "https://poloai.top",
        probeUrl: "https://poloai.top/api/status",
        rechargeRateCny: 1.6,
        claudeRatio: 1.0,
        gptRatio: 0.9,
        geminiRatio: 0.8,
        modelsSupported: "Claude, GPT, Gemini, DeepSeek, Grok",
        channelSource: "标准 NewAPI 分组架构（含特惠逆向组与企业官转稳定组自选）",
        freeCreditNote: "支持按量分组弹性切换",
        affInviteParam: null,
        contact: "站点内置客服",
        isFeatured: false,
        onlineStatus: "online",
        latencyMs: 185,
        uptimePct: 99.2,
      },
      {
        name: "OpenRouter (全球最大 AI 模型聚合官方基准)",
        baseUrl: "https://openrouter.ai",
        probeUrl: "https://openrouter.ai/api/v1/models",
        rechargeRateCny: 7.6,
        claudeRatio: 1.0,
        gptRatio: 1.0,
        geminiRatio: 1.0,
        modelsSupported: "Claude, GPT, Gemini, DeepSeek, Grok",
        channelSource: "海外官方 1:1 原价基准（充值收 5% 通道费，支持外币卡与加密货币）",
        freeCreditNote: "提供数十款 :free 免费模型",
        affInviteParam: null,
        contact: "官方 Discord",
        isFeatured: false,
        onlineStatus: "online",
        latencyMs: 142,
        uptimePct: 99.9,
      },
      {
        name: "DeepSeek 官方开放平台 (源头直连基准)",
        baseUrl: "https://platform.deepseek.com",
        probeUrl: "https://api.deepseek.com",
        rechargeRateCny: 7.25,
        claudeRatio: 1.0,
        gptRatio: 1.0,
        geminiRatio: 1.0,
        modelsSupported: "DeepSeek",
        channelSource: "深度求索官方直营 API（支持夜间错峰优惠与硬盘缓存命中超低价）",
        freeCreditNote: "错峰时段超低折扣",
        affInviteParam: null,
        contact: "官方文档中心",
        isFeatured: false,
        onlineStatus: "online",
        latencyMs: 118,
        uptimePct: 99.6,
      },
      {
        name: "阿里云百炼 DashScope (通义千问 / Coding Plan)",
        baseUrl: "https://bailian.console.aliyun.com",
        probeUrl: "https://dashscope.aliyuncs.com",
        rechargeRateCny: 7.25,
        claudeRatio: 1.0,
        gptRatio: 1.0,
        geminiRatio: 1.0,
        modelsSupported: "Qwen, DeepSeek",
        channelSource: "阿里云企业级高可用 SLA 通道，兼容 OpenAI SDK 接口规范",
        freeCreditNote: "新开通赠百万免费额度",
        affInviteParam: null,
        contact: "阿里云工单",
        isFeatured: false,
        onlineStatus: "online",
        latencyMs: 110,
        uptimePct: 99.9,
      },
      {
        name: "火山方舟 Volcengine Ark (字节高并发推理网关)",
        baseUrl: "https://www.volcengine.com/product/ark",
        probeUrl: "https://ark.cn-beijing.volces.com",
        rechargeRateCny: 7.25,
        claudeRatio: 1.0,
        gptRatio: 1.0,
        geminiRatio: 1.0,
        modelsSupported: "DeepSeek, Doubao",
        channelSource: "字节跳动超大并发 TPM 带宽池，适合生产业务防限流兜底",
        freeCreditNote: "各模型赠送 50万体验额度",
        affInviteParam: null,
        contact: "火山引擎支持",
        isFeatured: false,
        onlineStatus: "online",
        latencyMs: 125,
        uptimePct: 99.9,
      },
      {
        name: "智谱开放平台 BigModel (GLM Coding 包月套餐)",
        baseUrl: "https://open.bigmodel.cn",
        probeUrl: "https://open.bigmodel.cn",
        rechargeRateCny: 7.25,
        claudeRatio: 1.0,
        gptRatio: 1.0,
        geminiRatio: 1.0,
        modelsSupported: "GLM",
        channelSource: "智谱官方 API，提供高性价比包月 Coding Plan 畅享编程调用",
        freeCreditNote: "新户赠体验资源包",
        affInviteParam: null,
        contact: "智谱开发者社区",
        isFeatured: false,
        onlineStatus: "online",
        latencyMs: 132,
        uptimePct: 99.8,
      },
      {
        name: "月之暗面 Moonshot Kimi 开放平台",
        baseUrl: "https://platform.moonshot.cn",
        probeUrl: "https://api.moonshot.cn",
        rechargeRateCny: 7.25,
        claudeRatio: 1.0,
        gptRatio: 1.0,
        geminiRatio: 1.0,
        modelsSupported: "Kimi",
        channelSource: "Kimi k2 / 超长无损上下文官方直连，支持 Context Caching 省费",
        freeCreditNote: "注册送 ¥15 体验金",
        affInviteParam: null,
        contact: "官方论坛",
        isFeatured: false,
        onlineStatus: "online",
        latencyMs: 128,
        uptimePct: 99.8,
      },
      {
        name: "Groq Cloud (全球极速 LPU 硬件推理云)",
        baseUrl: "https://console.groq.com",
        probeUrl: "https://api.groq.com",
        rechargeRateCny: 7.25,
        claudeRatio: 1.0,
        gptRatio: 1.0,
        geminiRatio: 1.0,
        modelsSupported: "Llama, Qwen, DeepSeek",
        channelSource: "自研 LPU 芯片每秒输出超 800 Token，适合实时语音与极速翻译",
        freeCreditNote: "提供永久免费开发限流档",
        affInviteParam: null,
        contact: "Groq Discord",
        isFeatured: false,
        onlineStatus: "online",
        latencyMs: 88,
        uptimePct: 99.7,
      },
    ],
  });

  // 3. 创建 12 大高搜索量标准 AI 订阅 SKU（全面覆盖主流 AI 搜索长尾词）
  const pGeminiPro = await prisma.product.create({
    data: {
      slug: "gemini-pro-year",
      name: "Gemini Pro 成品号 / 年卡季度卡与反重力号对比",
      brand: "Gemini",
      category: "成品号 / CDK",
      officialPriceCny: 145.0,
      officialPriceNote: "$19.99/月 · Google One AI Pro (2TB~5TB + Gemini Pro)",
      lowRegionNote: "土耳其 / 尼日利亚 Google Play 官方内购折合约 ¥56~¥68/月",
      summary:
        "实时聚合全网 Google AI Pro 季度成品号、年卡老邮箱号、个人原号自助兑换码(CDK)以及带 Antigravity 反重力 RT 凭证账号报价。",
      keywords:
        "gemini pro, google ai pro, 反重力, antigravity, gemini三个月, gemini一年, gemini 3.1pro",
      excludeKeywords: "ultra, ulrta, 20tb, 30tb",
      sortOrder: 1,
    },
  });

  const pGeminiUltra = await prisma.product.create({
    data: {
      slug: "gemini-ultra-month",
      name: "Gemini AI Ultra (5x / 20x) 满血订阅与代充对比",
      brand: "Gemini",
      category: "代充 / 成品号",
      officialPriceCny: 1450.0,
      officialPriceNote: "$199.99/月 (20x 30TB) 或 $99.99/月 (5x 20TB) · 含 Veo 视频与最高配额",
      lowRegionNote: "部分低汇率区 Google One 升级优惠档约 7~8 折",
      summary:
        "面向重度多模态生成（Veo / Flow）与超高频编码用户的 Google AI Ultra 5x/20x 顶配方案对比，区分原号 CDK 自助充与独享成品月卡。",
      keywords: "gemini ultra, gemini ai ultra, gemini ulrta, 20tb, 30tb",
      excludeKeywords: "",
      sortOrder: 2,
    },
  });

  const pClaudeMax = await prisma.product.create({
    data: {
      slug: "claude-max-month",
      name: "Claude Max (5x $100 / 20x $200) 独享与正规代充对比",
      brand: "Claude",
      category: "代充 / 成品号",
      officialPriceCny: 725.0,
      officialPriceNote: "$100/月 (Max 5x) 或 $200/月 (Max 20x) · Claude Code 旗舰订阅",
      lowRegionNote: "美区 iOS 礼品卡或菲律宾/智利区正规卡冲约 ¥680~¥730 (5x)",
      summary:
        "专为 Claude Code 高强度工程重构设计的 5 倍/20 倍大窗口计划。重点对比免交密码 CDK 自助卡冲、iOS 正价直充与已过 KYC 美区独享成品号。",
      keywords: "claude max, max5x, max 5x, max 20x, claude 100刀, claude 200刀",
      excludeKeywords: "",
      sortOrder: 3,
    },
  });

  const pClaudePro = await prisma.product.create({
    data: {
      slug: "claude-pro-month",
      name: "Claude Pro ($20档) 月卡成品号与 iOS 正规代充",
      brand: "Claude",
      category: "代充 / 成品号",
      officialPriceCny: 145.0,
      officialPriceNote: "$20/月 · Anthropic 官方个人 Pro 会员",
      lowRegionNote: "美区 App Store 正规礼品卡内购约 ¥138~¥146/月",
      summary:
        "日常主力 Claude Sonnet / Opus 个人订阅比价。涵盖免密自助充值 CDK、美区 iOS 免排队秒充以及满月老邮箱独享成品号。",
      keywords: "claude pro, claude会员, claude 20刀, claude老号",
      excludeKeywords: "max, 5x, 20x, kyc认证",
      sortOrder: 4,
    },
  });

  const pChatgptPlus = await prisma.product.create({
    data: {
      slug: "chatgpt-plus-month",
      name: "ChatGPT Plus 代充 / 菲区CDK / Team 独享席位对比",
      brand: "ChatGPT",
      category: "CDK / 代充 / 成品号",
      officialPriceCny: 145.0,
      officialPriceNote: "$20/月 · OpenAI 官方 Plus 订阅",
      lowRegionNote: "菲律宾区卡冲 CDK 约 ¥100~¥112；印区 Go 档约 ¥35；Team 车位约 ¥35~¥45",
      summary:
        "全网销量最大的 AI 订阅单品。清晰对比三种主流路径：① 菲区/谷歌免密自助充值 CDK（保本人老号聊天记录）；② 实卡独享成品月卡；③ 高性价比 Team 独享子号。",
      keywords:
        "chatgpt plus, gpt plus, g plus, plus代充, plus 代充, plus已接码, chatgpt go, 10x team, chatgpt team",
      excludeKeywords: "pro 5x, pro 20x, pro 100, pro 200, pro 500",
      sortOrder: 5,
    },
  });

  const pChatgptPro = await prisma.product.create({
    data: {
      slug: "chatgpt-pro-month",
      name: "ChatGPT Pro / Codex Pro ($100 5x / $200 20x) 订阅对比",
      brand: "ChatGPT",
      category: "CDK / 成品号",
      officialPriceCny: 1450.0,
      officialPriceNote: "$200/月 (Pro 200) 或 $100/月 (Pro 100) · 满血推理与 Codex 编程",
      lowRegionNote: "智利区 / 菲律宾区正规卡冲 CDK 5x 约 ¥450~¥650，20x 约 ¥905~¥1050",
      summary:
        "面向重度推理与 OpenAI Codex 云端软件工程任务的高配计划。汇总菲区/智利区免密自助卡冲 CDK 与带账单收据的正规卡付成品号。",
      keywords:
        "chatgpt pro, gpt pro, codex pro, pro 5x, pro 20x, pro 100, pro 200, pro 500",
      excludeKeywords: "",
      sortOrder: 6,
    },
  });

  const pCursorPro = await prisma.product.create({
    data: {
      slug: "cursor-pro-month",
      name: "Cursor Pro 独享月卡与 AI 编程高速请求包对比",
      brand: "Cursor",
      category: "成品号 / 代充",
      officialPriceCny: 145.0,
      officialPriceNote: "$20/月 · 500 次 Fast Premium 请求 + 无限慢速队列",
      lowRegionNote: "年付折算 $16/月；第三方正规独享或权益包约 ¥55~¥135/月",
      summary:
        "AI 编程 IDE 首选订阅。自动过滤几块钱的白号/试用重置脚本噪音，聚焦正式月卡代充、独享成品号及 Kiro 开发者高积分账号。",
      keywords: "cursor pro, cursorpro, cursor官网, kiro promax",
      excludeKeywords: "白号, 接马, 接码",
      sortOrder: 7,
    },
  });

  const pSuperGrok = await prisma.product.create({
    data: {
      slug: "supergrok-month",
      name: "xAI SuperGrok ($30档) 官方代充与独享成品号",
      brand: "Grok",
      category: "代充 / 成品号",
      officialPriceCny: 218.0,
      officialPriceNote: "$30/月 · xAI SuperGrok 独立高阶推理与 DeepSearch",
      lowRegionNote: "低汇率区官方卡冲或带 SSO 独享成品号约 ¥45~¥145/月",
      summary:
        "对比 xAI SuperGrok 30 刀官充质保月卡与带 SSO 网页独享成品号，下单前注意查看是否支持第三方客户端或仅限网页直登。",
      keywords: "supergrok, grok premium, grok 会员, grok pro",
      excludeKeywords: "free, 普号",
      sortOrder: 8,
    },
  });

  const pPerplexity = await prisma.product.create({
    data: {
      slug: "perplexity-pro-year",
      name: "Perplexity Pro 年卡兑换码 (CDK) 与独享会员对比",
      brand: "Perplexity",
      category: "年卡 CDK / 成品号",
      officialPriceCny: 1450.0,
      officialPriceNote: "$200/年 ($20/月) · AI 深度学术与联网搜索旗舰",
      lowRegionNote: "海外运营商/教育联名 1 年期官方兑换码 (CDK) 市场价仅 ¥45~¥98/年",
      summary:
        "极具性价比的 AI 联网搜索引擎会员：通过海外电信运营商合作发放的 12 个月官方优惠兑换码，可直接在自己老账号上零密码激活整年 Pro 权益。",
      keywords: "perplexity, pplx",
      excludeKeywords: "",
      sortOrder: 9,
    },
  });

  const pMidjourney = await prisma.product.create({
    data: {
      slug: "midjourney-month",
      name: "Midjourney Standard / Pro 个人代充与独立慢速拼车",
      brand: "Midjourney",
      category: "代充 / 拼车",
      officialPriceCny: 218.0,
      officialPriceNote: "$30/月 (Standard 15h Fast + 无限 Relax) / $60/月 (Pro)",
      lowRegionNote: "正规外币卡个人 Discord/网页直充约 ¥198~¥215；独立频道拼车约 ¥35~¥55/月",
      summary:
        "设计师刚需 AI 绘图订阅。高频商用出图建议选正规外币卡个人号直充（保留作品隐私）；轻度使用可选带独立私密频道的固定人数拼车。",
      keywords: "midjourney, mj会员, mj代充",
      excludeKeywords: "",
      sortOrder: 10,
    },
  });

  const pCopilot = await prisma.product.create({
    data: {
      slug: "github-copilot-year",
      name: "GitHub Copilot Pro 个人月卡/年卡与教育包对比",
      brand: "Copilot",
      category: "代充 / 成品号",
      officialPriceCny: 725.0,
      officialPriceNote: "$10/月 或 $100/年 · VS Code / JetBrains 原生集成",
      lowRegionNote: "GitHub Global Campus 学生开发者认证权益号市场价约 ¥65~¥120/年",
      summary:
        "支持切换 Claude Sonnet、GPT 与 Gemini 多模型的老牌 IDE 补全订阅。注意区分正规个人卡直充与教育包认证成品号的封号质保期。",
      keywords: "github copilot, copilot pro",
      excludeKeywords: "",
      sortOrder: 11,
    },
  });

  const pWindsurf = await prisma.product.create({
    data: {
      slug: "windsurf-pro-month",
      name: "Windsurf Pro (Codeium) AI 编程 IDE 独享与代充对比",
      brand: "Windsurf",
      category: "成品号 / 代充",
      officialPriceCny: 109.0,
      officialPriceNote: "$15/月 · Cascade 多文件 Agent 编码订阅",
      lowRegionNote: "官方首月活动或第三方外币卡正规代充约 ¥68~¥105/月",
      summary:
        "Cursor 最强竞品 AI 编辑器 Windsurf Pro ($15/月) 渠道报价汇总，对比全新独享带原生邮箱成品号与自己老账号直充方案。",
      keywords: "windsurf, codeium",
      excludeKeywords: "",
      sortOrder: 12,
    },
  });

  // 4. 录入 3 家 100% 真实公网在线发卡网（服务器每 20 分钟自动走真实 HTTP 抓取上百件真商品！）
  await prisma.source.create({
    data: {
      name: "小久卡网 (98-xj.com)",
      baseUrl: "https://98-xj.com",
      scrapeUrl: "https://98-xj.com/",
      adapterType: "auto",
      merchantContact: "主站自助查单 & 合作分店客服",
      firstSeenAt: daysAgo(240),
    },
  });

  await prisma.source.create({
    data: {
      name: "卡网24H自动发卡 (kawangai.com)",
      baseUrl: "https://kawangai.com",
      scrapeUrl: "https://kawangai.com/",
      adapterType: "auto",
      merchantContact: "站内在线工单 / 邮箱自动查单",
      firstSeenAt: daysAgo(155),
    },
  });

  await prisma.source.create({
    data: {
      name: "FunAI 数字发卡站 (ldxp.fun)",
      baseUrl: "https://ldxp.fun",
      scrapeUrl: "https://ldxp.fun/",
      adapterType: "auto",
      merchantContact: "站内顶部 TG 客服与频道",
      firstSeenAt: daysAgo(130),
    },
  });

  // 额外补充一家综合创意设计工具源以覆盖 Perplexity / Midjourney / Copilot / Windsurf 等垂类单品行情参考
  const sCreative = await prisma.source.create({
    data: {
      name: "极客生产力严选参考基准",
      baseUrl: "https://wzyp.cn/shop/SB9T68JP",
      scrapeUrl: "https://wzyp.cn.example.com/benchmark",
      adapterType: "auto",
      merchantContact: "链动寄售平台担保客服",
      firstSeenAt: daysAgo(320),
      lastCollectedAt: minsAgo(10),
      lastStatus: "ok",
    },
  });

  await prisma.offer.createMany({
    data: [
      {
        sourceId: sCreative.id,
        productId: pPerplexity.id,
        rawTitle: "Perplexity Pro 12个月官方合作年卡兑换码 (CDK)｜充自己老号免给密码｜质保激活",
        priceCny: 68.0,
        inStock: true,
        stockCount: 35,
        deliveryType: "卡密秒发",
        tags: JSON.stringify(["年卡12个月", "卡密自助充", "免交密码"]),
        targetUrl: "https://kawangai.com/",
      },
      {
        sourceId: sCreative.id,
        productId: pMidjourney.id,
        rawTitle: "Midjourney Standard ($30标准档) 个人独立账号正规外币卡代充｜无限Relax慢速出图",
        priceCny: 205.0,
        inStock: true,
        stockCount: 20,
        deliveryType: "人工发货",
        tags: JSON.stringify(["老号代充", "满30天"]),
        targetUrl: "https://98-xj.com/",
      },
      {
        sourceId: sCreative.id,
        productId: pMidjourney.id,
        rawTitle: "Midjourney Pro 6人固定精品独立私密频道拼车月卡（互不看图・质保满月）",
        priceCny: 42.0,
        inStock: true,
        stockCount: 12,
        deliveryType: "自动发货",
        tags: JSON.stringify(["家庭组车位", "私密频道"]),
        targetUrl: "https://ldxp.fun/",
      },
      {
        sourceId: sCreative.id,
        productId: pCopilot.id,
        rawTitle: "GitHub Copilot Pro 独享年卡（已过学生开发者包认证・带原生邮箱・质保180天）",
        priceCny: 89.0,
        inStock: true,
        stockCount: 16,
        deliveryType: "自动发货",
        tags: JSON.stringify(["年卡12个月", "独享账号", "带原生邮箱"]),
        riskNote: "避免频繁跨国切换 GitHub 登录 IP",
        targetUrl: "https://kawangai.com/",
      },
      {
        sourceId: sCreative.id,
        productId: pWindsurf.id,
        rawTitle: "Windsurf Pro ($15正式月卡) 全新独享成品号｜含 500 Flow Action Credits",
        priceCny: 82.0,
        inStock: true,
        stockCount: 19,
        deliveryType: "自动发货",
        tags: JSON.stringify(["独享账号", "带原生邮箱"]),
        targetUrl: "https://ldxp.fun/",
      },
    ],
  });

  // 5. 生成 12 个标准品最近 14 天价格趋势基线数据
  const trendSeeds = [
    { id: pGeminiPro.id, min: 28, med: 45 },
    { id: pGeminiUltra.id, min: 680, med: 1150 },
    { id: pClaudeMax.id, min: 680, med: 890 },
    { id: pClaudePro.id, min: 138, med: 155 },
    { id: pChatgptPlus.id, min: 70, med: 110 },
    { id: pChatgptPro.id, min: 480, med: 850 },
    { id: pCursorPro.id, min: 55, med: 115 },
    { id: pSuperGrok.id, min: 45, med: 115 },
    { id: pPerplexity.id, min: 65, med: 88 },
    { id: pMidjourney.id, min: 42, med: 198 },
    { id: pCopilot.id, min: 85, med: 120 },
    { id: pWindsurf.id, min: 78, med: 98 },
  ];

  for (const t of trendSeeds) {
    for (let i = 13; i >= 0; i--) {
      const dateStr = daysAgo(i).toISOString().slice(0, 10);
      const wave = Math.sin(i * 0.65) * (t.min * 0.05);
      await prisma.priceSnapshot.create({
        data: {
          productId: t.id,
          dateStr,
          minPriceCny: Number((t.min + wave).toFixed(2)),
          medianPriceCny: Number((t.med + wave * 0.8).toFixed(2)),
          inStockChannels: 3 + (i % 4),
        },
      });
    }
  }

  // 6. 写入 8 家跑付收量号台数据
  await prisma.paofuBoard.createMany({
    data: [
      {
        platform: "Claude",
        name: "Claude-Tmdapi 主力号台",
        status: "收量中",
        priceSummary: "OP ¥3.8/刀 · F5 ¥4.3/刀",
        unitPriceCny: 4.3,
        settlement: "24H 随时结算 · USDT / 支付宝",
        bizType: "Coding / 蒸馏",
        models: "Opus / Sonnet 全系",
        plans: "Team, Max 5x, Max 20x",
        requirement:
          "支持 Claude Team 及 Max 5x/20x 账号接入面板自动统计消耗，按实际跑出官方美元等价 Token 每日或随时提现结算，单号不限最低起跑量。",
        contact: "联系本站站长免费撮合直通高价台",
        sortOrder: 1,
      },
      {
        platform: "Claude",
        name: "Claude-Supper 纯编码台",
        status: "收量中",
        priceSummary: "OP ¥3.5↑/刀（10号以上包量 ¥3.7/刀）",
        unitPriceCny: 3.5,
        settlement: "24H 随时结算 · 秒回款",
        bizType: "Coding 专线",
        models: "OP (Opus 优先)",
        plans: "Pro, Max 5x, Max 20x",
        requirement:
          "纯海外企业 Coding 流量池消耗，请求频率温和不易封号，适合手头有闲置个人 Pro 或 Max 额度的号主长期挂机回血。",
        contact: "站长客服协助验号上台",
        sortOrder: 2,
      },
      {
        platform: "Claude",
        name: "Claude-闪电混跑台",
        status: "收量中",
        priceSummary: "OP ¥2.9/刀 · 混跑不挑号",
        unitPriceCny: 2.9,
        settlement: "日结 / 满 50 元随时结",
        bizType: "Coding / 蒸馏",
        models: "OP / Sonnet",
        plans: "Pro, Team, 5x, 20x",
        requirement: "接受短期尾号（剩余 >3 天即可上台），支持 OAuth Session 托管自助上下号。",
        contact: "点击右上角客服群获取今日收量口令",
        sortOrder: 3,
      },
      {
        platform: "Gemini",
        name: "Gemini-G1 主力收量台",
        status: "收量中",
        priceSummary: "保量 5W 额度 ¥2.4/刀 · 不保量 ¥2.3/刀",
        unitPriceCny: 2.4,
        settlement: "24H 随时结算 · USDT/口令红包",
        bizType: "Coding / 蒸馏",
        models: "Gemini 全模型 (含 Pro / Antigravity)",
        plans: "Pro, Ultra, 反重力资格号",
        requirement:
          "长期稳定收 Google AI Pro / Ultra 及带 Antigravity RT 凭证号；提供自助上下号面板，实时查看每小时消耗刀数。",
        contact: "联系站长对接 G1 专属后台",
        sortOrder: 4,
      },
      {
        platform: "Gemini",
        name: "Gemini-Never 批量台",
        status: "收量中",
        priceSummary: "全模型 ¥2.3/刀",
        unitPriceCny: 2.3,
        settlement: "随时结算",
        bizType: "Coding / 蒸馏",
        models: "Gemini 全模型",
        plans: "Pro, Ultra",
        requirement: "适合批量工作室供号（10 号起优先排高并发池），消化速度快，满额自动停跑保护账号。",
        contact: "进 TG 跑付交流群私聊群管",
        sortOrder: 5,
      },
      {
        platform: "Gemini",
        name: "Gemini-量序 Ultra 专台",
        status: "收量中",
        priceSummary: "Ultra 专线 ¥2.2↑/刀",
        unitPriceCny: 2.2,
        settlement: "24H 随时结算",
        bizType: "Coding 专线",
        models: "Gemini Ultra 20x / 5x",
        plans: "Ultra",
        requirement: "仅收 Ultra 高配套餐号，纯海外 IDE 插件真实开发调用，极低风控率。",
        contact: "联系站长客服登记",
        sortOrder: 6,
      },
      {
        platform: "OpenAI",
        name: "Codex-极光推理收量台",
        status: "收量中",
        priceSummary: "Pro $200档闲置额度 ¥2.6/刀 · Plus/Team ¥2.1/刀",
        unitPriceCny: 2.6,
        settlement: "日结 USDT / 支付宝",
        bizType: "Coding / DeepResearch",
        models: "GPT Pro / Codex / o系列推理",
        plans: "ChatGPT Pro ($200), Pro 100, Team",
        requirement:
          "主打 ChatGPT Pro $100/$200 月卡月底用不完的闲置推理与 Codex 额度回收，按后台真实 Token 折算。",
        contact: "联系站长安排测试机位",
        sortOrder: 7,
      },
      {
        platform: "Gemini",
        name: "Gemini-镜衡二台",
        status: "控量中",
        priceSummary: "全模型 ¥1.8/刀（仅老户续跑）",
        unitPriceCny: 1.8,
        settlement: "T+1 日结",
        bizType: "蒸馏",
        models: "Gemini 全模型",
        plans: "Pro",
        requirement: "当前下游池接近满载，仅接老合作工作室补号，新号主建议优先选 G1 或 Never 台。",
        contact: "暂停新户散单",
        sortOrder: 8,
      },
    ],
  });

  // 7. 写入 6 篇高搜索意图原创中文 SEO 深度指南（覆盖核心购买长尾词）
  await prisma.article.createMany({
    data: [
      {
        slug: "chatgpt-plus-cheapest-safe-ways-china-guide",
        title: "2026 国内开通 ChatGPT Plus 最便宜稳妥的 4 种方式对比（菲区 CDK / iOS 礼品卡 / Team 车位 / 成品号）",
        category: "避坑指南",
        summary:
          "不想被黑卡代充封掉用了两年的主账号？一篇看懂菲律宾区免密卡冲 CDK、美区 App Store 礼品卡自充与 Team 子号席位的真实价格与风险边界。",
        contentMd: `### 一、 四种主流开通方式的真实价格与安全等级

1. **菲律宾区 / 智利区免密自助兑换码 CDK（约 ¥100 ~ ¥115 / 月）**：目前性价比与安全性最平衡的方案。**全程无需把账号密码交给商家**，自己在兑换页核验充值到本人无订阅的 Free 账号，通常带 30 天掉订阅按天退款质保。
2. **美区 App Store 官方礼品卡内购（约 ¥140 ~ ¥148 / 月）**：安全系数天花板，零封号风险，适合存放了大量核心工作记忆的主力老号。
3. **ChatGPT Team 企业工作区独享子号（约 ¥35 ~ ¥45 / 月）**：对话记录与同车其他人隔离，额度比普通 Plus 更高；唯一缺点是若母号翻车需换工作区，记得定期导出重要记录。
4. **实卡新开独享成品月卡（约 ¥65 ~ ¥80 / 月）**：买来即用带邮箱和 2FA，适合临时高强度用一个月就扔的过渡需求。

### 二、 下单前必看的防坑细节

- 认准右侧实时比价表中**公开收录时间长、明确标注「免交密码 CDK」或「质保 28~30 天」**的渠道；
- 凡是标价几块钱却写着 Plus 的，99% 是普通 Free 白号或引流专拍单，本站防作弊引擎已自动为你折叠剔除。`,
        relatedProductId: pChatgptPlus.id,
        publishedAt: daysAgo(0),
      },
      {
        slug: "gemini-pro-finished-account-vs-antigravity-guide",
        title: "为什么 Gemini Pro 成品号从 ¥13 到 ¥145 差了十倍？协议号、5TB 原号 CDK 与反重力 RT 凭证全拆解",
        category: "避坑指南",
        summary:
          "买 Google AI Pro 之前必读：彻底搞懂 3 个月活动优惠号、带 Antigravity 反重力 RT 凭证开发号与 5TB Google One 正规直充的区别。",
        contentMd: `### 一、 三类完全不同的 Gemini Pro 商品千万别买错

- **活动链接 / 短期成品小号（约 ¥13 ~ ¥42）**：通过教育、Pixel 设备或地区新户优惠批量激活的成品 Google 号，价格极便宜，适合低成本尝鲜网页版 Gemini Pro。
- **带 Antigravity 反重力验证 + RT 凭证老号（约 ¥35 ~ ¥78）**：专门面向使用 **Google Antigravity** 智能体 IDE 的开发者，已过资格验证并附带 Refresh Token，到手即可在开发工具中拉满额度。
- **本人原号 5TB Google One Pro 自助 CDK（约 ¥140 ~ ¥148 / 月）**：充值到你自己的主力谷歌老号（需先退出旧家庭组并关闭旧付款资料），享受完整官方云空间与 30 天订阅质保。`,
        relatedProductId: pGeminiPro.id,
        publishedAt: daysAgo(1),
      },
      {
        slug: "claude-code-api-relay-vs-claude-max-cost-math",
        title: "Claude Code 程序员算账：充 API 中转站还是直接开 Claude Max 5x/20x 更省钱？",
        category: "成本横评",
        summary:
          "高强度写代码一天烧掉几百万 Token？实测对比按量调用官转 API 中转站与包月订阅 Claude Max ($100/$200) + 闲置时段跑付回血的真实账单。",
        contentMd: `### 一、 轻度与重度开发者的分水岭在哪？

- **每月写代码 ≤ 8 天（或主要做单文件问答）**：去本站顶部的 **【API 中转】** 板块挑一家响应延迟在 150ms 以内、综合折算价在 **¥1.6 ~ ¥2.3 / 官价$1** 的稳定通道按量充值最划算，用多少花多少，完全不怕官方封个人网页号。
- **每天重度跑多文件 Agent 重构**：Claude Opus / Sonnet 长上下文一次会话就可能消耗 $2~$5 官方额度，包月 **Claude Max 5x ($100档，卡网 CDK 约 ¥700 左右)** 每 5 小时刷新一次超大配额，重度用一个月相当于省下上千元 API 费。

### 二、 进阶回血技巧

如果你开了 Claude Max 20x 但周末或夜间完全不用，还可以参考本站 **【跑付收量】** 板块里纯 Coding 专线的回收单价，合理消化闲置窗口期补贴订阅开销。`,
        relatedProductId: pClaudeMax.id,
        publishedAt: daysAgo(1),
      },
      {
        slug: "perplexity-pro-cdk-annual-redemption-guide",
        title: "Perplexity Pro 官网 $200/年，为什么卡网正规年卡兑换码 (CDK) 只要几十块钱？",
        category: "地区低价教程",
        summary:
          "揭秘海外电信运营商（如软银、SKT、T-Mobile 等）联名发放的 Perplexity Pro 1年期官方促销码原理与零风险激活步骤。",
        contentMd: `### 为什么几十块的 Perplexity Pro 年卡不是黑卡？

Perplexity 官方为了在全球抢占搜索市场，与多家海外电信运营商、高校及硬件厂商推出了 **12 个月免费联名 Promo Code（促销兑换码）**。这些兑换码在二级市场批量流转成本极低（通常 **¥50 ~ ¥90 / 年**），而且是在 Perplexity 官网结算页直接输入兑换码抵扣为 $0 激活，**不涉及任何盗刷信用卡拒付风险**，也不用把账号密码交给卖家，是目前全网最值得闭眼入的正规羊毛之一。`,
        relatedProductId: pPerplexity.id,
        publishedAt: daysAgo(2),
      },
      {
        slug: "how-to-spot-fake-low-rate-api-relays",
        title: "API 中转站防坑指南：如何识破“1 元 1 刀超低充值汇率，暗改 5 倍扣费倍率与掺假逆向模型”",
        category: "避坑指南",
        summary:
          "选 API 中转站绝不能只看充值几折！教你用「充值汇率 × 模型倍率 × 缓存折扣」三步算出真实成本，并识别套壳降智渠道。",
        contentMd: `### 一、 只看“几元一刀”必踩大坑

在 NewAPI / OneAPI 面板体系中，你的真实花费等于：**充值单价 (¥/刀) × 模型分组倍率 × 补全输出倍率**。有些不良站点挂着「¥0.8 充 $1」吸引眼球，背地里把 Claude 设为 4.5 倍率、且关闭了 Prompt Caching 缓存减免，实际跑 Claude Code 比 ¥2.3/刀 1.0x 官倍站还要贵两倍！

因此，在本站 **【API 中转】** 监测榜中，我们一律直接为你乘好倍率展示 **「实际综合折算价」**。

### 二、 铁律：永远按周小额充值

不管哪家中转站口碑多好，永远遵循 **「先用注册赠送额度测通工具链 ➔ 每次只充 20~50 元周用额度」** 的习惯，把主动权牢牢握在自己手里。`,
        relatedProductId: pClaudePro.id,
        publishedAt: daysAgo(3),
      },
      {
        slug: "cursor-pro-vs-windsurf-pro-developer-choice",
        title: "Cursor Pro ($20) vs Windsurf Pro ($15) 深度对比：哪款 AI 编程 IDE 更适合国内开发者？",
        category: "快讯评测",
        summary:
          "从多文件 Agent 重构准确率、Fast 请求扣费机制到第三方卡网成品号价格与防锁机器码策略全面对比。",
        contentMd: `### 核心体验与订阅成本对比

- **Cursor Pro（官网 $20/月，卡网成品/权益号约 ¥55~¥135）**：生态最成熟、Tab 代码补全手感依然是行业第一梯队，500 次 Fast 请求用完后可无限排慢速队列或挂载自定义 API Key。
- **Windsurf Pro（官网 $15/月，卡网独享号约 ¥75~¥100）**：原生定价便宜 25%，Cascade 跨文件上下文感知非常流畅，适合想低成本体验原生 Agent 编码的开发者。`,
        relatedProductId: pCursorPro.id,
        publishedAt: daysAgo(4),
      },
    ],
  });

  console.log("✅ 查AI价生产级基础数据写入完成（随后启动采集任务即可从真实公网发卡网拉回上百条实时报价）！");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
