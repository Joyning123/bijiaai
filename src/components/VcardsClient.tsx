"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, Minus, ShieldCheck, X } from "lucide-react";

const CARDS = [
  {
    id: "zovocard",
    name: "ZovoCard · AI 订阅专用虚拟卡（官方合作直通）",
    bin: "美区高权重 Visa / Mastercard · 实测过 OpenAI / Claude / Cursor",
    note: "站长实测在用 · 保留自己官方老号 0 封号直充，支持网页与 API 绑卡",
    featured: true,
    topupFeePct: 2.0,
    payMethods: "USDT / 支付宝便捷充值",
    kyc: "在线极速开通 · 专属邀请码 FM2RZZUF",
    href: "/go/vcard/zovocard?from=vcards_table",
    external: true,
    support: { openai: "ok", claude: "ok", cursor: "ok", gemini: "ok", mj: "ok" } as const,
  },
  {
    id: "apple-gc",
    name: "16688 担保美区 Apple 礼品卡内购（无卡替代）",
    bin: "App Store 内购订阅 · 不走信用卡风控",
    note: "仅适合 iOS App 内购（不支持 Cursor / 网页 API 绑卡）",
    featured: false,
    topupFeePct: 3.5,
    payMethods: "16688 平台担保支付宝买卡",
    kyc: "需自备 iPhone/iPad + 美区 Apple ID",
    href: "/",
    external: false,
    support: { openai: "ok", claude: "ok", cursor: "no", gemini: "ok", mj: "no" } as const,
  },
];

function PassBadge({ state, label }: { state: "ok" | "warn" | "no"; label: string }) {
  if (state === "ok") {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-bold text-emerald-700">
        <Check className="h-3 w-3" /> {label}
      </span>
    );
  }
  if (state === "warn") {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10.5px] font-bold text-amber-700">
        <Minus className="h-3 w-3" /> {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10.5px] font-bold text-rose-700">
      <X className="h-3 w-3" /> {label}
    </span>
  );
}

export function VcardsClient() {
  const [usd, setUsd] = useState(20);

  return (
    <div className="mx-auto max-w-[1280px] px-3 sm:px-5 py-4 sm:py-6 space-y-4 sm:space-y-5">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 sm:px-5 py-4">
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-950">
              官号自充专区 · ZovoCard 虚拟卡实测通道
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              不买第三方共享/成品号，直接给自己的 ChatGPT / Claude / Cursor / OpenAI API 绑卡充值，0 封号保留聊天记录
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-semibold">测算直充</span>
            <select
              value={usd}
              onChange={(e) => setUsd(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-bold text-slate-800 tnum"
            >
              <option value={20}>$20 (Plus / Claude Pro / Cursor)</option>
              <option value={100}>$100 (Claude Max 5x)</option>
              <option value={200}>$200 (ChatGPT Pro / Max 20x)</option>
            </select>
          </div>
        </div>

        {/* ZovoCard Hero Conversion Card */}
        <div className="m-3.5 sm:m-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/80 via-white to-emerald-50/70 p-4 sm:p-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                <ShieldCheck className="h-3.5 w-3.5" /> 站长实测唯一推荐虚拟卡
              </span>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                支持 OpenAI · Claude · Cursor · Midjourney · API
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                邀请码: FM2RZZUF
              </span>
            </div>
            <h2 className="text-base sm:text-xl font-extrabold text-slate-950">
              ZovoCard 国际虚拟卡 — 自己官号直充不丢聊天记录
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
              适合不想买成品号反复换号、需要长期稳定订阅 ChatGPT Plus / Claude Pro / Cursor Pro 或给海外 API 绑卡的个人与开发者。通过本站专属邀请通道注册即可极速开卡。
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
            <a
              href="/go/vcard/zovocard?from=vcards_hero"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-blue-800 transition"
            >
              前往 ZovoCard 极速开卡 <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <span className="text-[11px] text-slate-500 text-center sm:text-right">
              已自动携带专属邀请码 <strong className="font-mono text-slate-800">FM2RZZUF</strong>
            </span>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto border-t border-slate-100">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase text-slate-500">
                <th className="px-4 py-2.5">官号自充方案</th>
                <th className="px-4 py-2.5 text-right">实充到手估算</th>
                <th className="px-4 py-2.5">AI 平台实测过卡矩阵</th>
                <th className="px-4 py-2.5">适用场景</th>
                <th className="px-4 py-2.5 text-right">直达入口</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {CARDS.map((c) => {
                const estCny = (usd * (1 + c.topupFeePct / 100) * 7.25).toFixed(1);
                return (
                  <tr
                    key={c.id}
                    className={c.featured ? "bg-blue-50/35 hover:bg-blue-50/60 transition" : "hover:bg-slate-50 transition"}
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <strong className="text-sm text-slate-950">{c.name}</strong>
                        {c.featured && (
                          <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0 text-[10px] font-bold text-blue-700">
                            官方合作通道
                          </span>
                        )}
                      </div>
                      <div className="text-[11.5px] text-slate-500 mt-0.5">{c.bin}</div>
                      <div className="text-[11.5px] text-slate-600 mt-0.5">{c.note}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className={`text-base font-extrabold tnum ${c.featured ? "text-blue-700" : "text-slate-900"}`}>
                        ≈ ¥{estCny}
                      </div>
                      <div className="text-[11px] text-slate-500 tnum">
                        按 ${usd} + {c.topupFeePct}% 估算
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1 max-w-[270px]">
                        <PassBadge state={c.support.openai} label="OpenAI" />
                        <PassBadge state={c.support.claude} label="Claude" />
                        <PassBadge state={c.support.cursor} label="Cursor" />
                        <PassBadge state={c.support.gemini} label="Gemini" />
                        <PassBadge state={c.support.mj} label="MJ" />
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-semibold text-slate-800">{c.payMethods}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{c.kyc}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {c.external ? (
                        <a
                          href={c.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                        >
                          去 ZovoCard 开卡 →
                        </a>
                      ) : (
                        <Link
                          href={c.href}
                          className="inline-flex items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          查 16688 礼品卡
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Native Mobile Cards */}
        <div className="md:hidden flex flex-col gap-2.5 bg-slate-50 p-3">
          {CARDS.map((c) => {
            const estCny = (usd * (1 + c.topupFeePct / 100) * 7.25).toFixed(1);
            return (
              <div
                key={c.id}
                className={`rounded-2xl border p-3.5 space-y-2.5 ${
                  c.featured ? "border-blue-300 bg-blue-50/30" : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-slate-950">{c.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{c.bin}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`text-lg font-extrabold tnum ${c.featured ? "text-blue-700" : "text-slate-900"}`}>
                      ≈ ¥{estCny}
                    </div>
                    <div className="text-[10.5px] text-slate-500">充 ${usd}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  <PassBadge state={c.support.openai} label="OpenAI" />
                  <PassBadge state={c.support.claude} label="Claude" />
                  <PassBadge state={c.support.cursor} label="Cursor" />
                  <PassBadge state={c.support.gemini} label="Gemini" />
                  <PassBadge state={c.support.mj} label="MJ" />
                </div>
                <div className="text-[11.5px] text-slate-600">{c.payMethods} · {c.kyc}</div>
                {c.external ? (
                  <a
                    href={c.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full rounded-xl bg-blue-700 py-2 text-center text-xs font-bold text-white"
                  >
                    去 ZovoCard 极速开卡 →
                  </a>
                ) : (
                  <Link
                    href={c.href}
                    className="block w-full rounded-xl border border-slate-200 bg-white py-2 text-center text-xs font-bold text-slate-700"
                  >
                    去查 16688 礼品卡
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div>
          <strong className="text-sm text-slate-950">不确定选成品号、ZovoCard 虚拟卡还是 TTKey API？</strong>
          <p className="mt-0.5 text-xs text-slate-600">
            怕封号留聊天记录选 <strong>ZovoCard 官号自充</strong>，追求极致低价选 <strong>16688 担保店</strong>，高频写代码选 <strong>TTKey API（0.15x）</strong>。
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/calculator"
            className="rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
          >
            打开省钱计算器 →
          </Link>
        </div>
      </div>
    </div>
  );
}
