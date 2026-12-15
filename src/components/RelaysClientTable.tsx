"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  Award,
  ExternalLink,
  Gift,
  PlusCircle,
  Zap,
} from "lucide-react";

export interface ApiRelayItem {
  id: string;
  name: string;
  baseUrl: string;
  rechargeRateCny: number;
  claudeRatio: number;
  gptRatio: number;
  geminiRatio: number;
  modelsSupported: string;
  channelSource: string;
  freeCreditNote: string | null;
  contact: string | null;
  isFeatured: boolean;
  onlineStatus: string;
  latencyMs: number;
  uptimePct: number;
  lastProbedAt: string | null;
}

const OFFICIAL_USD_CNY = 7.25;

export function RelaysClientTable({ relays }: { relays: ApiRelayItem[] }) {
  const [modelFilter, setModelFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"cost" | "speed">("cost");

  const families = ["ALL", "Claude", "GPT", "Gemini", "DeepSeek", "Grok"];

  const filtered = relays
    .filter((r) => {
      if (modelFilter === "ALL") return true;
      return r.modelsSupported.toLowerCase().includes(modelFilter.toLowerCase());
    })
    .sort((a, b) => {
      // 推荐置顶始终排最前（方便站长置顶自己的主力中转站）
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      if (sortBy === "speed") {
        if (a.onlineStatus !== b.onlineStatus) {
          return a.onlineStatus === "online" ? -1 : 1;
        }
        return a.latencyMs - b.latencyMs;
      }
      // 默认按 Claude 实际综合成本 (充值汇率 × Claude倍率) 升序
      const costA = a.rechargeRateCny * a.claudeRatio;
      const costB = b.rechargeRateCny * b.claudeRatio;
      return costA - costB;
    });

  return (
    <div className="space-y-5">
      {/* 筛选与排序工具条（手机端芯片可单行横向顺滑滑动） */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs">
        <div className="-mx-1 px-1 flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap">
          {families.map((fam) => {
            const active = modelFilter === fam;
            return (
              <button
                key={fam}
                type="button"
                onClick={() => setModelFilter(fam)}
                className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {fam === "ALL" ? `全部通道 (${relays.length})` : fam}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 text-xs">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "cost" | "speed")}
            className="min-w-0 flex-1 sm:flex-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700"
          >
            <option value="cost">按综合折算成本从低到高</option>
            <option value="speed">按响应延迟与稳定性优先</option>
          </select>

          <Link
            href="/submit"
            className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 font-semibold text-blue-700 hover:bg-blue-100 transition"
          >
            <PlusCircle className="h-3.5 w-3.5" /> 提交中转
          </Link>
        </div>
      </div>

      {/* 手机端原生竖排 API 中转站卡片列表（免横滑，核心折算价一目了然） */}
      <div className="md:hidden space-y-3">
        {filtered.map((r) => {
          const effectiveClaudeCny = Number((r.rechargeRateCny * r.claudeRatio).toFixed(2));
          const discountFold = Number(((effectiveClaudeCny / OFFICIAL_USD_CNY) * 10).toFixed(1));
          const modelChips = r.modelsSupported
            .split(/[,，/]/)
            .map((s) => s.trim())
            .filter(Boolean);

          return (
            <div
              key={r.id}
              className={`rounded-2xl border p-4 space-y-3 shadow-2xs ${
                r.isFeatured
                  ? "border-blue-400 bg-gradient-to-br from-blue-50/50 via-white to-emerald-50/40 ring-1 ring-blue-200"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {r.onlineStatus === "online" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      在线 {r.latencyMs}ms
                    </span>
                  ) : r.onlineStatus === "slow" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                      <Activity className="h-3 w-3" /> 高延迟 {r.latencyMs}ms
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                      离线超时
                    </span>
                  )}
                  <span className="text-[11px] text-slate-500">可用率 {r.uptimePct}%</span>
                </div>

                {r.isFeatured && (
                  <span className="inline-flex items-center gap-0.5 rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    <Award className="h-3 w-3" /> #1 严选推荐
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-slate-900">{r.name}</h3>
                <p className="mt-0.5 text-xs text-slate-500 leading-snug">{r.channelSource}</p>
              </div>

              {/* 汇率与综合折算成本双格对照 */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200/90 bg-slate-50/80 p-2.5 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 block">等价官方 $1 实际成本</span>
                  <div className="mt-0.5 text-base font-extrabold text-emerald-600">
                    ¥{effectiveClaudeCny.toFixed(2)}
                  </div>
                  <span className="text-[10px] font-semibold text-emerald-700">
                    {discountFold < 9.8 ? `约官方 ${discountFold} 折` : "官方原价基准"}
                  </span>
                </div>
                <div className="border-l border-slate-200 pl-2.5 space-y-0.5 text-[11px]">
                  <div>
                    充值：<strong className="text-slate-900">¥{r.rechargeRateCny.toFixed(2)}/刀</strong>
                  </div>
                  <div>
                    Claude：<strong className="text-slate-800">{r.claudeRatio}x</strong> · GPT：
                    <strong className="text-slate-800">{r.gptRatio}x</strong>
                  </div>
                  <div className="text-slate-500">Gemini：{r.geminiRatio}x</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {modelChips.map((m) => (
                  <span
                    key={m}
                    className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                  >
                    {m}
                  </span>
                ))}
                {r.freeCreditNote && (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    <Gift className="h-2.5 w-2.5 text-amber-600" />
                    {r.freeCreditNote}
                  </span>
                )}
              </div>

              {r.contact && (
                <div className="text-[11px] text-blue-600 font-medium truncate">
                  客服：{r.contact}
                </div>
              )}

              <a
                href={`/go/relay/${r.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition shadow-2xs"
              >
                <Zap className="h-3.5 w-3.5" /> 前往控制台测速 <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          );
        })}
      </div>

      {/* 桌面端 API 中转站实时监测对比宽表 */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3.5">实时探活 & 可用率</th>
              <th className="px-4 py-3.5">中转站名称、上游披露与客服</th>
              <th className="px-4 py-3.5">充值系数</th>
              <th className="px-4 py-3.5">模型倍率 (Claude / GPT / Gemini)</th>
              <th className="px-4 py-3.5">实际综合折算价</th>
              <th className="px-4 py-3.5 text-right">前往测速</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => {
              const effectiveClaudeCny = Number((r.rechargeRateCny * r.claudeRatio).toFixed(2));
              const discountFold = Number(
                ((effectiveClaudeCny / OFFICIAL_USD_CNY) * 10).toFixed(1)
              );
              const modelChips = r.modelsSupported
                .split(/[,，/]/)
                .map((s) => s.trim())
                .filter(Boolean);

              return (
                <tr
                  key={r.id}
                  className={`transition ${
                    r.isFeatured ? "bg-blue-50/35 hover:bg-blue-50/60" : "hover:bg-slate-50/80"
                  }`}
                >
                  {/* 探活状态与延迟 */}
                  <td className="px-4 py-4 whitespace-nowrap align-top">
                    <div className="flex items-center gap-1.5">
                      {r.onlineStatus === "online" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          在线 {r.latencyMs}ms
                        </span>
                      ) : r.onlineStatus === "slow" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                          <Activity className="h-3 w-3" />
                          高延迟 {r.latencyMs}ms
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                          离线超时
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 text-[11px] font-medium text-slate-500">
                      近 7 日可用率 <strong className="text-slate-800">{r.uptimePct}%</strong>
                    </div>
                  </td>

                  {/* 站点资料与模型家族 */}
                  <td className="px-4 py-4 max-w-sm align-top">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-slate-900 text-sm">{r.name}</span>
                      {r.isFeatured && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          <Award className="h-3 w-3" /> 严选推荐
                        </span>
                      )}
                    </div>

                    <div className="mt-1 text-xs text-slate-500">{r.channelSource}</div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {modelChips.map((m) => (
                        <span
                          key={m}
                          className="rounded bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {m}
                        </span>
                      ))}
                      {r.freeCreditNote && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          <Gift className="h-3 w-3 text-amber-600" />
                          {r.freeCreditNote}
                        </span>
                      )}
                    </div>

                    {r.contact && (
                      <div className="mt-1.5 text-[11px] text-blue-600 font-medium">
                        售后/交流：{r.contact}
                      </div>
                    )}
                  </td>

                  {/* 充值汇率 */}
                  <td className="px-4 py-4 whitespace-nowrap align-top">
                    <div className="font-bold text-slate-900">
                      ¥{r.rechargeRateCny.toFixed(2)} <span className="text-xs font-normal text-slate-500">/ 1刀额度</span>
                    </div>
                    <div className="text-[11px] text-slate-400">官方原价 ≈ ¥7.25/刀</div>
                  </td>

                  {/* 倍率透明对比 */}
                  <td className="px-4 py-4 whitespace-nowrap align-top text-xs space-y-1">
                    <div>
                      <span className="text-slate-500">Claude:</span>{" "}
                      <strong className="text-slate-800">{r.claudeRatio}x</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">GPT/Codex:</span>{" "}
                      <strong className="text-slate-800">{r.gptRatio}x</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Gemini:</span>{" "}
                      <strong className="text-slate-800">{r.geminiRatio}x</strong>
                    </div>
                  </td>

                  {/* 实际折算真实成本（防止低汇率高倍率套路！） */}
                  <td className="px-4 py-4 whitespace-nowrap align-top">
                    <div className="text-lg font-extrabold text-emerald-600">
                      ¥{effectiveClaudeCny.toFixed(2)}
                      <span className="text-xs font-normal text-slate-500"> / 等价$1</span>
                    </div>
                    <span className="inline-block mt-0.5 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      {discountFold < 9.8 ? `约官方 ${discountFold} 折` : "官方原价基准"}
                    </span>
                  </td>

                  {/* 直达按钮 */}
                  <td className="px-4 py-4 whitespace-nowrap align-top text-right">
                    <a
                      href={`/go/relay/${r.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition shadow-2xs"
                    >
                      <Zap className="h-3.5 w-3.5" /> 访问控制台 <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
