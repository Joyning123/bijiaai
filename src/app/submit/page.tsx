"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";

export default function SubmitChannelPage() {
  const [subType, setSubType] = useState<"shop" | "relay" | "paofu">("shop");
  const [shopName, setShopName] = useState("");
  const [shopUrl, setShopUrl] = useState("");
  const [templateType, setTemplateType] = useState("自动识别");
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [errMsg, setErrMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setErrMsg("");

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subType,
          shopName,
          shopUrl,
          templateType:
            subType === "paofu"
              ? "跑付号台"
              : subType === "relay"
              ? "API中转站"
              : templateType,
          contact,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "提交失败");
      }
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setErrMsg(err instanceof Error ? err.message : "提交失败");
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-9 space-y-6 shadow-xs">
        <div>
          <span className="rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-semibold text-blue-700">
            免费申请收录 · 发卡网 & 跑付号台双通道
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
            提交 AI 发卡店铺 或 跑付收量号台
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-500 leading-relaxed">
            提交后进入站长后台待审队列，审核通过后即刻展示到前台比价榜或跑付收量看板。
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 rounded-2xl bg-slate-100 p-1.5 border border-slate-200 text-[11px] sm:text-xs font-bold">
          <button
            type="button"
            onClick={() => setSubType("shop")}
            className={`rounded-xl py-2.5 px-1 transition ${
              subType === "shop"
                ? "bg-white text-blue-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            🛒 发卡店铺
          </button>
          <button
            type="button"
            onClick={() => setSubType("relay")}
            className={`rounded-xl py-2.5 px-1 transition ${
              subType === "relay"
                ? "bg-white text-blue-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            ⚡ API中转站
          </button>
          <button
            type="button"
            onClick={() => setSubType("paofu")}
            className={`rounded-xl py-2.5 px-1 transition ${
              subType === "paofu"
                ? "bg-white text-emerald-700 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            💰 跑付号台
          </button>
        </div>

        {status === "done" ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">提交成功，已进入站长审核队列！</h3>
            <p className="text-xs text-slate-600">
              审核通过后将自动加入实时比价抓取池或跑付收量看板。
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {subType === "paofu" ? "跑付号台名称 *" : "店铺/渠道名称 *"}
              </label>
              <input
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder={
                  subType === "paofu"
                    ? "例如：Claude-极速收量台 / Gemini-G2"
                    : "例如：极客AI源头小铺"
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {subType === "paofu"
                  ? "号台面板网址（选填，纯客服对接可留空）"
                  : "公开商品页网址 (URL) *"}
              </label>
              <input
                required={subType === "shop"}
                value={shopUrl}
                onChange={(e) => setShopUrl(e.target.value)}
                placeholder="https://your-site.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {subType === "shop" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    发卡网系统模板
                  </label>
                  <select
                    value={templateType}
                    onChange={(e) => setTemplateType(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="自动识别">智能自动嗅探 (推荐)</option>
                    <option value="独角数卡">独角数卡 (Dujiaoka)</option>
                    <option value="链动小铺">链动小铺 / JSON接口</option>
                    <option value="异次元">异次元发卡 (ACG-Faka)</option>
                    <option value="动态网页">动态渲染站 (Firecrawl提取)</option>
                  </select>
                </div>
              )}

              <div className={subType === "paofu" ? "sm:col-span-2" : ""}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  对接客服联系方式 (TG / 微信 / QQ) *
                </label>
                <input
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="例如：TG: @yourhandle 或 微信: your_wx"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {subType === "paofu"
                  ? "收量单价、需求模型、支持套餐与结算周期说明 *"
                  : "主营商品与质保 / AFF 返佣说明（选填）"}
              </label>
              <textarea
                rows={3}
                required={subType === "paofu"}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  subType === "paofu"
                    ? "例如：收 Claude Max 5x/20x，OP 报价 ¥3.8/刀，Coding专线，24H随时结算USDT/支付宝..."
                    : "例如：主营 Gemini Pro 真机季度号；支持站长 10% AFF 返佣..."
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {status === "error" && <p className="text-xs text-rose-600">{errMsg}</p>}

            <button
              type="submit"
              disabled={status === "loading"}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 font-bold text-white hover:bg-blue-700 disabled:opacity-50 transition"
            >
              <Send className="h-4 w-4" />
              {status === "loading" ? "正在提交..." : "提交审核"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
