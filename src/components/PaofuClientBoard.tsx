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
  QrCode,
  Sparkles,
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

  const dynamicPlatforms = Array.from(new Set(boards.map((b) => b.platform)));
  const platforms = ["ALL", ...dynamicPlatforms];

  const filtered = boards.filter((b) => {
    if (platform !== "ALL" && b.platform.toLowerCase() !== platform.toLowerCase()) {
      return false;
    }
    if (onlyActive && b.status !== "收量中") {
      return false;
    }
    return true;
  });

  const ownContactLine = [
    ownerContacts.wechatId ? `微信: ${ownerContacts.wechatId}` : "",
    ownerContacts.telegramUser ? `TG: ${ownerContacts.telegramUser}` : "",
    ownerContacts.qqGroup ? `QQ: ${ownerContacts.qqGroup}` : "",
  ]
    .filter(Boolean)
    .join(" / ");

  function copyCoopTemplate(b: PaofuBoardItem) {
    const text = `【查AI价-跑付供号对接】咨询「${b.name}」当前报价（${b.priceSummary}）\n我的号型/套餐：___\n可用模型：${b.models}\n账号数量：___ 个，请问目前可安排上台吗？`;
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
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                      {b.platform}
                    </span>
                    {b.targetUrl && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                        <Sparkles className="h-3 w-3" /> 自助扫码托管
                      </span>
                    )}
                  </div>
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
                    <span className="text-slate-400 shrink-0">对接群/客服</span>
                    <span className="text-blue-700 font-semibold text-right truncate max-w-[190px]">
                      {ownContactLine || b.contact}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                {b.targetUrl ? (
                  <>
                    <a
                      href={b.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-2xs"
                    >
                      立即注册托管出租 <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveModal(b)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                    >
                      <Info className="h-3.5 w-3.5" /> 说明/进群
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveModal(b)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
                    >
                      <QrCode className="h-3.5 w-3.5" /> 扫码进群 / 联系对接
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
                          <Copy className="h-3.5 w-3.5" /> 复制报号
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 自有社群强引流横幅（所有跑付访客沉淀到站长自己的微信群 / TG） */}
      <div className="rounded-3xl border border-blue-200 bg-gradient-to-r from-blue-50/80 via-white to-emerald-50/80 p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-5">
        <div className="space-y-1.5">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-blue-600 shrink-0" />
            手头有闲置 Claude Max / Gemini Ultra 额度？直接进【查AI价跑付交流群】
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            群内实时播报各台收量涨跌与车位状态，也可直接加微信{" "}
            <strong className="text-blue-700 select-all">
              {ownerContacts.wechatId || "Chuanxi0099"}
            </strong>{" "}
            / TG{" "}
            <strong className="text-blue-700 select-all">
              {ownerContacts.telegramUser || "@Jojo886"}
            </strong>{" "}
            / QQ{" "}
            <strong className="text-blue-700 select-all">
              {ownerContacts.qqGroup || "3474338815"}
            </strong>{" "}
            快速对接或申请收录新号台。
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <img
            src="/wechat-group-qr.jpg"
            alt="查AI价跑付微信群"
            className="h-20 w-20 rounded-xl border border-blue-200 bg-white object-contain p-1 shadow-2xs"
          />
          <Link
            href="/submit?type=paofu"
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition shadow-2xs"
          >
            号台入驻 →
          </Link>
        </div>
      </div>

      {/* 号台详情弹窗：直接嵌入站长自己的企业微信群二维码与微信/TG/QQ，肥水不流外人田 */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-3.5 sm:p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-2xl"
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
              <div className="font-bold text-slate-800 flex items-center gap-1">
                <Info className="h-3.5 w-3.5 text-blue-600" /> 上号说明：
              </div>
              <p className="text-slate-600 leading-relaxed bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                {activeModal.requirement}
              </p>
            </div>

            {/* 100% 本站自有私域承接：微信群二维码 + 站长微信/TG/QQ */}
            <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 flex flex-col sm:flex-row items-center gap-4">
              <img
                src="/wechat-group-qr.jpg"
                alt="查AI价微信交流群"
                className="h-28 w-28 rounded-xl border border-blue-200 bg-white object-contain p-1 shrink-0"
              />
              <div className="space-y-1.5 text-xs text-center sm:text-left">
                <div className="font-extrabold text-blue-950 text-sm">
                  扫码进【查AI价交流群】或直接联系对接：
                </div>
                <div className="text-xs font-extrabold text-emerald-700 select-all">
                  {ownContactLine || activeModal.contact}
                </div>
                <div className="text-[11px] text-slate-600 leading-relaxed">
                  复制下方报号话术，扫码进群或私聊发送你的号型与数量即可快速对接上车。
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {activeModal.targetUrl ? (
                <a
                  href={activeModal.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
                >
                  直达注册并扫码托管账号 <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => copyCoopTemplate(activeModal)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedId === activeModal.id ? "已复制报号话术！" : "一键复制报号对接话术"}
                </button>
              )}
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
