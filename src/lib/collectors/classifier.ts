import type { Product } from "@prisma/client";

export interface RawScrapedItem {
  rawTitle: string;
  priceCny: number;
  inStock: boolean;
  stockCount: number | null;
  deliveryType: string;
  targetUrl: string;
}

export interface ClassificationResult {
  productId: string | null;
  matchedSlug: string | null;
  tags: string[];
  riskNote: string | null;
  method: "dictionary" | "llm" | "unmatched";
}

export interface LlmRuntimeConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

const FEATURE_TAG_RULES: Array<{ pattern: RegExp; tag: string }> = [
  { pattern: /反重力|antigravity/i, tag: "包反重力" },
  { pattern: /\brt\b|refresh\s*token|带凭证/i, tag: "带RT凭证" },
  { pattern: /首登/i, tag: "保首登" },
  { pattern: /保\s*30\s*天|质保\s*30\s*天|质保一月|包月质保/i, tag: "质保30天" },
  { pattern: /自助接码|100%\s*来码|自动接码/i, tag: "自助接码" },
  { pattern: /250\s*(?:额度|点|credits)/i, tag: "250点" },
  { pattern: /500\s*(?:额度|点|credits)/i, tag: "500点" },
  { pattern: /1000\s*(?:额度|点|credits|积分)/i, tag: "1000点" },
  { pattern: /2000\s*(?:额度|点|credits|积分)/i, tag: "2000点" },
  { pattern: /真机/i, tag: "真机订阅" },
  { pattern: /独享/i, tag: "独享账号" },
  { pattern: /家庭组|车位/i, tag: "家庭组车位" },
  { pattern: /年卡|12个月|一年/i, tag: "年卡12个月" },
  { pattern: /3个月|季度|3-6个月|三或六个月/i, tag: "季度3个月" },
  { pattern: /代充|直充/i, tag: "老号代充" },
  { pattern: /卡密|cdk/i, tag: "卡密自助充" },
  { pattern: /5x/i, tag: "Max 5x" },
  { pattern: /20x/i, tag: "Max 20x" },
  { pattern: /原生邮箱|带邮箱|outlook|gmail/i, tag: "带原生邮箱" },
];

const RISK_RULES: Array<{ pattern: RegExp; note: string }> = [
  { pattern: /不质保|无质保|不包掉/i, note: "商家声明不质保中途掉订阅" },
  { pattern: /扫脸|人脸|过验证/i, note: "登录可能有概率触发扫脸/手机号验证" },
  { pattern: /协议/i, note: "协议开通号，风控掉订阅概率高于真机号" },
  { pattern: /不包反重力|无反重力|不可用反重力/i, note: "不支持 Antigravity 反重力额度" },
];

export async function classifyRawTitle(
  rawTitle: string,
  products: Product[],
  llmCfg?: LlmRuntimeConfig
): Promise<ClassificationResult> {
  // 兼容发卡网防和谐黑话（如 🐔pt / 鸡pt / 克劳德 / 大双子 等）
  const normalized = rawTitle
    .toLowerCase()
    .replace(/🐔\s*pt|鸡\s*pt|g-pt|g皮t/gi, "chatgpt")
    .replace(/克劳德/g, "claude")
    .replace(/双子座/g, "gemini")
    .replace(/grok\s*plus|grok\s*super|grok\s*3|grok\s*4/gi, "supergrok")
    .replace(/gpt\s*go|codex\s*go|半价\s*plus/gi, "chatgpt go")
    .replace(/codex\s*pro|codex\s*20x|codex\s*5x/gi, "codex pro");

  const tags = FEATURE_TAG_RULES.filter((r) => r.pattern.test(rawTitle)).map((r) => r.tag);
  const risks = RISK_RULES.filter((r) => r.pattern.test(rawTitle)).map((r) => r.note);
  const riskNote = risks.length > 0 ? risks.join("；") : null;

  const bySlug = (slug: string) => products.find((p) => p.slug === slug) ?? null;
  const pick = (slug: string): ClassificationResult | null => {
    const p = bySlug(slug);
    if (!p) return null;
    return { productId: p.id, matchedSlug: p.slug, tags, riskNote, method: "dictionary" };
  };

  // --- 智能优先意图层：把 接码 / 反重力扫码 / Codex额度 / Codex工具 / 纯净邮箱 / Kiro / 礼品卡 精准拆离，避免与订阅成品号互串 ---
  const isFinishedAccount =
    /成品号|成品|独享号|资格号|月卡|年卡|季卡|正价代充|官方直充|会员独享|未接[码马吗*]|已接[码马吗*]|送接[码马]|需要接[码马吗]|需要自己扫码|3个月|三个月|六个月|一年号|含.*pro订阅/i.test(
      rawTitle
    );

  // 1. 独立接码 / 扫码代过 / KYC 验证（排除成品号自带描述）
  if (!isFinishedAccount) {
    if (
      /(反重力|antigravity).*(扫码|代过|二验|verify|激活)|(谷歌|google|gemini).*(接[码马]|短信验证|代扫码|扫码认证|过二验|二验)/i.test(
        rawTitle
      )
    ) {
      const r = pick("google-verify");
      if (r) return r;
    }
    if (
      /(openai|chatgpt|gpt|codex).*(接[码马吗]|短信.*验证|一次性接|自助接|来码|验证手机|验证码)|(接[码马吗]|短信验证|一次性接码).*(openai|chatgpt|gpt|codex)/i.test(
        rawTitle
      )
    ) {
      const r = pick("openai-sms");
      if (r) return r;
    }
    if (
      /(claude|anthropic|cursor|paypal|discord|海外|通用|全球|多平台|接码平台).*(接[码马吗]|短信验证|收码|kyc)|(kyc).*(claude|认证|真人|验证)|(接[码马吗]|短信接码)(?!.*成品)/i.test(
        rawTitle
      ) &&
      !/(gemini|谷歌|google|反重力)/i.test(rawTitle)
    ) {
      const r = pick("claude-cursor-sms");
      if (r) return r;
    }
  }

  // 2. Codex 官方额度点数充值 (250 / 500 / 1000 / 2500 点，非 Pro 200刀成品号)
  if (
    /codex/i.test(normalized) &&
    /((250|500|1000|1500|2000|2500)\s*(额度|点|点数|credits)|codex\s*(额度|点数|credits|充值卡密))/i.test(
      rawTitle
    ) &&
    !/(pro\s*20x|pro\s*5x|200刀|100刀|成品号)/i.test(rawTitle)
  ) {
    const r = pick("codex-credits");
    if (r) return r;
  }

  // 3. Codex / ChatGPT 提链·工作台·自助工具周边
  if (
    /(codex|chatgpt|gpt|team|48team).*(提链|长链接|工作台|母号管理|优惠码.*检测|协议支付|工具|自助充值|辅助|兑换链接)/i.test(
      rawTitle
    ) &&
    !/(成品号|独享月卡|正价代充)/i.test(rawTitle)
  ) {
    const r = pick("codex-service");
    if (r) return r;
  }

  // 4. Kiro AI 编程账号
  if (/\bkiro\b|kiro\s*(pro|学生|教育|账号|积分|额度)/i.test(normalized)) {
    const r = pick("kiro-pro");
    if (r) return r;
  }

  // 5. 美区 / 菲区 Apple 礼品卡（排除直接写着 ChatGPT/Claude 代充的商品）
  if (
    /(apple|苹果|itunes|美区|菲区|日区|土区).*(礼品卡|gift\s*card|充值卡)/i.test(rawTitle) &&
    !/(chatgpt|gpt|claude|gemini|cursor|grok|midjourney|plus|pro|max)/i.test(normalized)
  ) {
    const r = pick("apple-giftcard");
    if (r) return r;
  }

  // 6. 纯净海外邮箱单号（严格排除带邮箱的 AI 订阅成品号）
  if (
    /(gmail|谷歌邮箱|outlook|hotmail|微软邮箱|icloud.*邮箱|edu.*邮箱|教育邮箱|纯净邮箱|谷歌老邮|google.*邮箱)/i.test(
      rawTitle
    ) &&
    !/(chatgpt|gpt|codex|claude|gemini|反重力|antigravity|cursor|grok|kiro|midjourney|perplexity|windsurf|copilot|plus|pro|max|ultra|team|会员|订阅|成品号|代充|接[码马])/i.test(
      normalized
    )
  ) {
    const r = pick("email-account");
    if (r) return r;
  }

  let bestProduct: Product | null = null;
  let bestScore = 0;

  for (const prod of products) {
    const includeWords = parseKeywordList(prod.keywords);
    const excludeWords = parseKeywordList(prod.excludeKeywords);

    if (excludeWords.some((w) => w && normalized.includes(w.toLowerCase()))) {
      continue;
    }

    let score = 0;
    for (const kw of includeWords) {
      if (kw && normalized.includes(kw.toLowerCase())) {
        score += kw.length >= 6 ? 3 : 2;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestProduct = prod;
    }
  }

  if (bestProduct && bestScore >= 2) {
    return {
      productId: bestProduct.id,
      matchedSlug: bestProduct.slug,
      tags,
      riskNote,
      method: "dictionary",
    };
  }

  const llmKey = llmCfg?.apiKey || process.env.LLM_API_KEY || "";
  const llmBase = llmCfg?.baseUrl || process.env.LLM_API_BASE_URL || "https://api.deepseek.com/v1";
  const llmModel = llmCfg?.model || process.env.LLM_MODEL || "deepseek-chat";

  if (llmKey && products.length > 0) {
    try {
      const skuOptions = products.map((p) => `${p.slug}: ${p.name}`).join("\n");
      const res = await fetch(`${llmBase.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${llmKey}`,
        },
        body: JSON.stringify({
          model: llmModel,
          temperature: 0,
          messages: [
            {
              role: "system",
              content:
                "你是AI订阅比价商品归类器。请将输入商品名归入最匹配的一个slug，若完全不属于任何AI商品则返回 null。只输出JSON: {\"slug\": \"xxx\" | null}",
            },
            {
              role: "user",
              content: `可选标准SKU:\n${skuOptions}\n\n待归类商品标题: ${rawTitle}`,
            },
          ],
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (res.ok) {
        const data = await res.json();
        const text: string = data?.choices?.[0]?.message?.content || "";
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          const found = products.find((p) => p.slug === parsed.slug);
          if (found) {
            return {
              productId: found.id,
              matchedSlug: found.slug,
              tags,
              riskNote,
              method: "llm",
            };
          }
        }
      }
    } catch {
      // 静默回退
    }
  }

  return {
    productId: null,
    matchedSlug: null,
    tags,
    riskNote,
    method: "unmatched",
  };
}

/**
 * 兼容 JSON 数组格式和后台直接用逗号填写的关键词字符串
 */
export function parseKeywordList(raw: string): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch {
      // fallback
    }
  }
  return trimmed
    .split(/[,，\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}
