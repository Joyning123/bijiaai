import type { Metadata } from "next";
import { Activity, AlertCircle, Cpu } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { RelaysClientTable } from "@/components/RelaysClientTable";

export const metadata: Metadata = {
  alternates: { canonical: "/relays" },
  title: "AI API 中转站实时探活与综合倍率比价榜 - Claude Code / Cursor / GPT 稳定通道",
  description:
    "每 20 分钟自动心跳探活监测主流 AI API 中转站可用率与响应延迟，统一按「充值系数 × 模型倍率」换算真实人民币成本，拒绝暗改倍率套路。",
};

export const dynamic = "force-dynamic";

export default async function RelaysPage() {
  const relays = await cachedQuery("relays:list", 60_000, () =>
    prisma.apiRelay.findMany({
      where: { enabled: true },
      orderBy: [{ isFeatured: "desc" }, { rechargeRateCny: "asc" }],
    })
  );

  const avgUptime =
    relays.length > 0
      ? (relays.reduce((s, r) => s + r.uptimePct, 0) / relays.length).toFixed(1)
      : "99.5";

  const minEffectiveCost =
    relays.length > 0
      ? Math.min(...relays.map((r) => r.rechargeRateCny * r.claudeRatio)).toFixed(2)
      : "1.50";

  const serialized = relays.map((r) => ({
    ...r,
    lastProbedAt: r.lastProbedAt ? r.lastProbedAt.toISOString() : null,
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* 清爽浅色 Hero（对标 zhihop.com API 中转站实时监测终端） */}
      <section className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-blue-50/40 to-slate-50 p-6 sm:p-10 space-y-6 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-semibold text-emerald-700">
            <Activity className="h-3.5 w-3.5" />
            每 20 分钟自动 HTTP 探活 · 当前收录 {relays.length} 家通道 · 全网平均可用率 {avgUptime}%
          </span>
          <span className="rounded-full bg-blue-50 border border-blue-200 px-3 py-1 font-semibold text-blue-700">
            兼容 Claude Code / Cursor / RooCode / Cherry Studio
          </span>
        </div>

        <div className="space-y-2 max-w-3xl">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            AI API 中转站实时探活监测 & 真实倍率比价榜
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            拒绝只看表面“1 元 1 刀”的低价噱头！本站自动把<strong>「站点充值汇率 × 模型扣费倍率」</strong>统一换算为<strong>等价官方 $1 额度的真实人民币到手成本</strong>，并持续监测接口存活率与响应延迟。
          </p>
        </div>

        {/* 3 大核心指标卡片 */}
        <div className="grid gap-3 sm:grid-cols-3 pt-1">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <span className="text-xs font-semibold text-emerald-800">当前全网最低折算成本</span>
            <div className="mt-1 text-2xl font-extrabold text-emerald-600">
              ¥{minEffectiveCost} <span className="text-xs font-normal text-emerald-700">/ 等价官价$1</span>
            </div>
            <span className="mt-1 block text-[11px] text-emerald-700/80">
              已合并模型倍率计算，无隐藏虚标
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <span className="text-xs font-semibold text-slate-500">官方直连美元汇率基准</span>
            <div className="mt-1 text-2xl font-bold text-slate-900">
              ≈ ¥7.25 <span className="text-xs font-normal text-slate-500">/ $1 美元</span>
            </div>
            <span className="mt-1 block text-[11px] text-slate-400">
              Anthropic / OpenAI 官网信用卡直充成本
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <Cpu className="h-3.5 w-3.5 text-blue-600" /> 选站核心公式
            </span>
            <div className="mt-1.5 text-xs font-semibold text-slate-700 leading-relaxed">
              真实成本 = 充值单价(¥/刀) × 模型倍率。写代码首选官转 1.0x 低延迟线；日常对话可选混池特惠线。
            </div>
          </div>
        </div>
      </section>

      {/* 中转站实时筛选与比价主表 */}
      <RelaysClientTable relays={serialized} />

      {/* 开发者防坑提醒 */}
      <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 text-xs text-amber-900 space-y-2">
        <div className="font-extrabold flex items-center gap-1.5 text-sm">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          API 中转站充值与使用避坑指南
        </div>
        <ul className="list-disc pl-4 space-y-1.5 leading-relaxed text-amber-900/90">
          <li>
            <b>按需小额充值</b>：第三方中转站普遍存在上游号池波动风险，建议按周或按月小额充值（如 ¥20~¥50 起测），切勿一次性囤积上千元余额。
          </li>
          <li>
            <b>警惕“超低汇率 + 暗改高倍率”</b>：部分站点宣传 ¥0.8 充 $1，但后台把 Claude Opus 倍率偷偷设为 5x（实际成本高达 ¥4.0/刀）。请直接以本表右侧换算后的<b>「实际综合折算价」</b>为准。
          </li>
          <li>
            <b>代码隐私安全</b>：涉及公司核心闭源商业机密仓库时，优先选择明确标注 AWS Bedrock / 企业合规直连或官方 API 通道。
          </li>
        </ul>
      </section>
    </div>
  );
}
