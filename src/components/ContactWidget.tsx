"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, ExternalLink, MessageSquare, QrCode, X } from "lucide-react";

export interface ContactInfoProps {
  telegramUser: string;
  telegramGroup: string;
  qqGroup: string;
  wechatId: string;
  wechatQrUrl?: string;
  contactEmail: string;
  contactNote?: string;
}

export function ContactWidget({
  info,
  variant = "header",
}: {
  info: ContactInfoProps;
  variant?: "header" | "floating";
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  function copyVal(key: string, val: string) {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  const tgUserClean = info.telegramUser.replace(/^@/, "");
  const qrSrc = info.wechatQrUrl || "/wechat-group-qr.jpg";

  const modalNode =
    open && mounted
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    官方微信群 · 跑付撮合 · 渠道收录合作
                  </span>
                  <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                    扫码进微信交流群 / 联系站长
                  </h3>
                  {info.contactNote && (
                    <p className="mt-1 text-xs text-slate-500">{info.contactNote}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrSrc}
                  alt="查AI价官方微信交流群二维码"
                  className="h-52 w-52 rounded-xl object-contain bg-white p-1.5 border border-slate-200 shadow-xs"
                />
                <span className="mt-2 text-xs font-bold text-emerald-800">
                  手机长按识别 / 微信扫一扫加入官方交流群
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                {info.wechatId && (
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                    <div>
                      <div className="text-slate-500">客服与商务合作微信</div>
                      <div className="font-bold text-emerald-700 mt-0.5 text-sm">
                        {info.wechatId}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyVal("wx", info.wechatId)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                    >
                      {copiedKey === "wx" ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> 已复制微信
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> 复制微信号
                        </>
                      )}
                    </button>
                  </div>
                )}

                {info.telegramUser && (
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                    <div>
                      <div className="text-slate-500">站长 Telegram 直连</div>
                      <div className="font-bold text-slate-900 mt-0.5">{info.telegramUser}</div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyVal("tg", info.telegramUser)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700 hover:bg-slate-100"
                      >
                        {copiedKey === "tg" ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        复制
                      </button>
                      <a
                        href={`https://t.me/${tgUserClean}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 font-semibold text-white hover:bg-blue-700"
                      >
                        私聊 <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                )}

                {info.qqGroup && (
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                    <div>
                      <div className="text-slate-500">站长客服 QQ</div>
                      <div className="font-bold text-slate-900 mt-0.5">{info.qqGroup}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyVal("qq", info.qqGroup)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-slate-700 hover:bg-slate-100"
                    >
                      {copiedKey === "qq" ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" /> 已复制 QQ
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> 复制 QQ 号
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {variant === "header" ? (
        <div className="relative group">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-bold text-emerald-800 hover:bg-emerald-100 transition shadow-2xs shrink-0"
          >
            <QrCode className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="sm:hidden">进微信群</span>
            <span className="hidden sm:inline">扫码进微信群</span>
          </button>

          {/* 鼠标悬停即刻弹出高清微信群二维码，免点击直扫 */}
          <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 absolute right-0 top-full pt-2 z-50 hidden sm:block">
            <div className="w-56 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl text-center space-y-2">
              <div className="text-xs font-extrabold text-slate-900">
                微信扫码进官方比价群
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrSrc}
                alt="查AI价微信群二维码"
                className="mx-auto h-44 w-44 rounded-xl object-contain border border-slate-100 bg-white p-1"
              />
              <div className="text-[11px] text-slate-600 leading-snug">
                客服微信：<strong className="text-emerald-700">{info.wechatId}</strong>
                <br />
                点击按钮可查看 TG / QQ
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden md:flex fixed bottom-6 right-6 z-40 flex-col items-end gap-2">
          {/* 桌面端右下角常驻悬浮小二维码卡（手机端已由顶部常驻「进微信群」按钮承接，避免遮挡按钮） */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="hidden xl:flex flex-col items-center rounded-2xl border border-emerald-200 bg-white p-2.5 shadow-lg shadow-slate-300/60 hover:border-emerald-400 transition group"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrSrc}
              alt="微信扫码进群"
              className="h-24 w-24 rounded-lg object-contain"
            />
            <span className="mt-1 text-[11px] font-bold text-emerald-700 group-hover:text-emerald-800">
              微信扫码进交流群
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-600 px-3.5 py-2 md:px-4 md:py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 transition"
          >
            <MessageSquare className="h-3.5 w-3.5 md:h-4 md:w-4" />
            <span className="sm:hidden">群/客服</span>
            <span className="hidden sm:inline">微信群二维码 / 客服</span>
          </button>
        </div>
      )}

      {modalNode}
    </>
  );
}
