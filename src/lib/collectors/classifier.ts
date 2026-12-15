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
    .replace(/🐔\s*pt|鸡\s*pt|g-pt/gi, "chatgpt")
    .replace(/克劳德/g, "claude")
    .replace(/双子座/g, "gemini")
    .replace(/grok\s*plus|grok\s*super|grok\s*3|grok\s*4/gi, "supergrok")
    .replace(/gpt\s*go|codex\s*go|半价\s*plus/gi, "chatgpt go")
    .replace(/codex\s*(?:250|500|1000|pro)|codex\s*plus/gi, "codex pro");

  const tags = FEATURE_TAG_RULES.filter((r) => r.pattern.test(rawTitle)).map((r) => r.tag);
  const risks = RISK_RULES.filter((r) => r.pattern.test(rawTitle)).map((r) => r.note);
  const riskNote = risks.length > 0 ? risks.join("；") : null;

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
