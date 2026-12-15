import { prisma } from "@/lib/prisma";

interface RemotePaofuQuote {
  label?: string;
  amount?: string | number;
  priceIncreased?: boolean;
  unitText?: string;
}

interface RemotePaofuStation {
  name?: string;
  websiteUrl?: string;
  platformTags?: string[];
  serviceTypes?: string[];
  modelTags?: string[];
  accountTags?: string[];
  requirementText?: string;
  collectionStatus?: string;
  instantSettlement?: boolean;
  sortOrder?: number;
  quotes?: RemotePaofuQuote[];
}

const STATUS_MAP: Record<string, string> = {
  collecting: "收量中",
  paused: "暂停收量",
  full: "暂时已满",
  unknown: "状态待确认",
};

const BIZ_MAP: Record<string, string> = {
  coding: "Coding",
  distillation: "蒸馏",
};

/**
 * 自动从公开跑付目录页 (paofu.one) 同步真实在营号台、实时单价与收量状态
 */
export async function syncRealPaofuBoards() {
  const t0 = Date.now();
  try {
    const res = await fetch("https://paofu.one", {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const rawHtml = await res.text();
    const unescaped = rawHtml.replace(/\\"/g, '"');
    const marker = '"stations":[';
    const idx = unescaped.indexOf(marker);
    if (idx === -1) {
      return { synced: 0 };
    }

    // 精确配对提取 stations JSON 数组
    const arrStart = idx + '"stations":'.length;
    let depth = 0;
    let arrEnd = -1;
    for (let i = arrStart; i < unescaped.length; i++) {
      const ch = unescaped[i];
      if (ch === "[") depth++;
      else if (ch === "]") {
        depth--;
        if (depth === 0) {
          arrEnd = i + 1;
          break;
        }
      }
    }
    if (arrEnd === -1) return { synced: 0 };

    const stations: RemotePaofuStation[] = JSON.parse(unescaped.slice(arrStart, arrEnd));
    if (!Array.isArray(stations) || stations.length === 0) return { synced: 0 };

    let synced = 0;
    for (const st of stations) {
      const name = String(st.name || "").trim();
      if (!name) continue;

      const platform = st.platformTags?.[0] || (name.toLowerCase().includes("claude") ? "Claude" : "Gemini");
      const status = STATUS_MAP[st.collectionStatus || "collecting"] || "收量中";
      const bizType =
        (st.serviceTypes || []).map((t) => BIZ_MAP[t] || t).join(" / ") || "Coding / 蒸馏";
      const models = (st.modelTags || []).join(" / ") || "全模型";
      const plans = (st.accountTags || []).map((p) => p.toUpperCase()).join(", ") || "PRO, ULTRA";

      const quotes = Array.isArray(st.quotes) ? st.quotes : [];
      let maxUnit = 0;
      const quoteParts: string[] = [];
      for (const q of quotes) {
        const amt = parseFloat(String(q.amount ?? "0"));
        if (!isNaN(amt) && amt > maxUnit) maxUnit = amt;
        const arrow = q.priceIncreased ? "↑" : "";
        const unit = q.unitText || "刀";
        quoteParts.push(`${q.label ? `${q.label} ` : ""}¥${q.amount}${arrow}/${unit}`);
      }
      const priceSummary = quoteParts.join(" · ") || "按实际消耗结算";
      const settlement = st.instantSettlement ? "24H 随时结算" : "按号台固定时段结算";
      const targetUrl = st.websiteUrl?.trim() || "https://paofu.one";
      const contact = st.websiteUrl?.trim()
        ? "号台供号面板直连 / TG: @zhizhishushu"
        : "TG: @zhizhishushu / 频道: t.me/ccpaofu";
      const requirement =
        st.requirementText?.trim() ||
        `公开${status}，支持 ${plans} 等套餐接入（${priceSummary}），上号前请通过号台公开渠道确认当日结算时段。`;

      const existing = await prisma.paofuBoard.findFirst({
        where: { name },
      });

      if (existing) {
        await prisma.paofuBoard.update({
          where: { id: existing.id },
          data: {
            platform,
            status,
            priceSummary,
            unitPriceCny: maxUnit || existing.unitPriceCny,
            settlement,
            bizType,
            models,
            plans,
            targetUrl,
            contact,
          },
        });
      } else {
        await prisma.paofuBoard.create({
          data: {
            platform,
            name,
            status,
            priceSummary,
            unitPriceCny: maxUnit || 2.0,
            settlement,
            bizType,
            models,
            plans,
            requirement,
            targetUrl,
            contact,
            sortOrder: st.sortOrder ?? 10,
          },
        });
      }
      synced++;
    }

    await prisma.collectLog.create({
      data: {
        taskType: "paofu_sync",
        targetName: "公开跑付号台行情同步",
        adapterUsed: "paofu_live_rsc",
        itemsFound: synced,
        status: "ok",
        message: `自动同步 ${synced} 个真实跑付号台最新收量单价与状态`,
        durationMs: Date.now() - t0,
      },
    });

    return { synced };
  } catch {
    return { synced: 0 };
  }
}
