"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Info,
  MessageCircle,
  PlusCircle,
  X,
} from "lucide-react";

export interface PaofuBoardItem {
  id: string;
  platform: string;
  name: string;
  status: string;
  priceSummary: string;
  unitPriceCny: number;
  settlement: string;
  bizType: string;
  models: string;
  plans: string;
  requirement: string;
  targetUrl: string | null;
  contact: string;
  updatedAt: string;
}

interface OwnerContacts {
  telegramUser: string;
  telegramGroup: string;
  qqGroup: string;
  wechatId: string;
}

export function PaofuClientBoard({
  boards,
  ownerContacts,
}: {
  boards: PaofuBoardItem[];
  ownerContacts: OwnerContacts;
}) {
  const [platform, setPlatform] = useState<string>("ALL");
  const [onlyActive, setOnlyActive] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<PaofuBoardItem | null>(null);

  const platforms = ["ALL", "Claude", "Gemini", "OpenAI"];

  const filtered = boards.filter((b) => {
    if (platform !== "ALL" && b.platform.toLowerCase() !== platform.toLowerCase()) {
      return false;
    }
    if (onlyActive && b.status !== "收量中") {
      return false;
    }
    return true;
  });

  function copyCoopTemplate(b: PaofuBoardItem) {
    const text = `【跑付供号咨询】看到贵台「${b.name}」当前报价（${b.priceSummary}），对接联系：${b.contact}\n我的号型/套餐：___\n可用模型：${b.models}\n账号数量：___ 个，请问目前可安排上台吗？`;
    navigator.clipboard.writeText(text);
    setCopiedId(b.id);
    setTimeout(() => setCopiedId(null), 2200);
  }

  return (
    <div className="space-y-8">
      {/* 筛选控制条 */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs">
        <div className="-mx-1 px-1 flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap">
          {platforms.map((p) => {
            const selected = platform === p;
            const count =
              p === "ALL"
                ? boards.length
                : boards.filter((b) => b.platform.toLowerCase() === p.toLowerCase()).length;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPlatform(p)}
                className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  selected
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {p === "ALL" ? `全部号台 (${count})` : `${p} (${count})`}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700">
            <input
              type="checkbox"
              checked={onlyActive}
              onChange={(e) => setOnlyActive(e.target.checked)}
              className="rounded border-slate-300 accent-blue-600"
            />
            仅看「收量中」
          </label>
          <Link
            href="/submit?type=paofu"
            className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 font-semibold text-blue-700 hover:bg-blue-100 transition"
          >
            <PlusCircle className="h-3.5 w-3.5" /> 号台入驻 / 更新
          </Link>
        </div>
      </div>

      {/* 号台白底卡片网格 */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((b) => {
          const planTags = b.plans
            .split(/[,，/]/)
            .map((s) => s.trim())
            .filter(Boolean);
          const isCollecting = b.status === "收量中";

          return (
            <div
              key={b.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-blue-400 hover:shadow-md transition"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                    {b.platform}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      isCollecting
                        ? "bg-emerald-50 border border-emerald-200 text-emerald-700"
                        : "bg-amber-50 border border-amber-200 text-amber-700"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isCollecting ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                      }`}
                    />
                    {b.status}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">{b.name}</h3>
                  <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
                    <div className="text-sm font-extrabold text-emerald-700">
                      {b.priceSummary}
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-emerald-800/80 font-medium">
                      <Clock className="h-3 w-3 text-emerald-600" />
                      {b.settlement}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs pt-1">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 shrink-0">业务类型</span>
                    <span className="text-slate-800 font-semibold text-right">{b.bizType}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400 shrink-0">需求模型</span>
                    <span className="text-slate-800 font-semibold text-right">{b.models}</span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-400 shrink-0 mt-0.5">适配套餐</span>
                    <div className="flex flex-wrap justify-end gap-1">
                      {planTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-blue-50 border border-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-between gap-2 pt-1.5 border-t border-slate-100">
                    <span className="text-slate-400 shrink-0">对接联系</span>
                    <span className="text-slate-800 font-semibold text-right truncate max-w-[180px]">
                      {b.contact}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(b)}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
                >
                  <Info className="h-3.5 w-3.5" /> 查看详情与对接
                </button>
                <button
                  type="button"
                  onClick={() => copyCoopTemplate(b)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  {copiedId === b.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" /> 已复制
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> 复制信息
                    </>
                  )}
                </button>
                {b.targetUrl && !b.targetUrl.includes(".example.com") && (
                  <a
                    href={b.targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-600 hover:text-blue-600"
                    title="访问号台官网"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 号台入驻征集横幅（中立导航定位，不把站长私人微信误导为收号买方） */}
      <div className="rounded-3xl border border-blue-200 bg-gradient-to-r from-blue-50/80 via-white to-emerald-50/80 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-blue-600 shrink-0" />
            你是跑付收量号台运营方，或知道其他真实收量渠道？
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            本站仅中立聚合真实在营跑付号台的公开报价与官方对接入口（不代收账号、不赚号主差价）。欢迎真实号台免费提交入驻或更新实时单价。
          </p>
        </div>
        <Link
          href="/submit?type=paofu"
          className="shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition shadow-2xs"
        >
          免费申请收录号台 →
        </Link>
      </div>

      {/* 号台详情白底弹窗（兼容小屏手机滚动） */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-3.5 sm:p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  {activeModal.platform} · {activeModal.status}
                </span>
                <h3 className="mt-1.5 text-xl font-extrabold text-slate-900">
                  {activeModal.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-1.5 text-xs">
              <div className="text-base font-extrabold text-emerald-700">
                {activeModal.priceSummary}
              </div>
              <div className="text-slate-600">结算方式：{activeModal.settlement}</div>
              <div className="text-slate-600">
                业务与模型：{activeModal.bizType} · {activeModal.models}
              </div>
              <div className="text-slate-600">支持套餐：{activeModal.plans}</div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-slate-800">号台详细说明与上号要求：</div>
              <p className="text-slate-600 leading-relaxed bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                {activeModal.requirement}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs space-y-1.5">
              <div className="text-emerald-900 font-medium">该号台公开对接渠道：</div>
              <div className="text-sm font-extrabold text-emerald-700 select-all">
                {activeModal.contact}
              </div>
              {activeModal.targetUrl && !activeModal.targetUrl.includes(".example.com") && (
                <a
                  href={activeModal.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline pt-0.5"
                >
                  直达该号台公开页面 / 供号面板 <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <div className="text-[11px] text-slate-500 pt-0.5">
                风险提示：本站仅同步公开号台行情，上号前请自行向号台核实当日结算时段与规则。
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => copyCoopTemplate(activeModal)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedId === activeModal.id ? "已复制报号话术！" : "一键复制报号对接话术"}
              </button>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
