"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, ExternalLink, MessageSquare, X, ZoomIn } from "lucide-react";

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
  variant?: "header" | "floating" | "footer";
}) {
  const [open, setOpen] = useState(false);
  const [qrZoom, setQrZoom] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open && !qrZoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (qrZoom) setQrZoom(false);
        else setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, qrZoom]);

  function copyVal(key: string, val: string) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(val).catch(() => null);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  const tgUserClean = (info.telegramUser || "@Jojo886").replace(/^@/, "");
  const qrSrc = info.wechatQrUrl || "/wechat-group-qr.jpg";

  const modalNode =
    open && mounted
      ? createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-3 sm:p-4"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-[530px] max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    联系我们 · 官方比价 / 跑付交流群
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    店铺投稿收录、跑付收量对接、虚拟卡 / API 咨询直接找站长
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  aria-label="关闭"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3.5 p-5">
                {/* Large Vertical Enterprise WeChat QR + Click to Popout HD Lightbox */}
                <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-center sm:text-left">
                  <button
                    type="button"
                    onClick={() => setQrZoom(true)}
                    title="点击弹出高清大图扫码"
                    className="group shrink-0 flex flex-col items-center gap-1 rounded-xl border border-emerald-300 bg-white p-1.5 shadow-xs hover:border-emerald-500 hover:shadow-md transition cursor-zoom-in"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrSrc}
                      alt="查AI价官方微信交流群二维码"
                      className="h-[205px] w-[164px] rounded-lg object-contain block"
                    />
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                      <ZoomIn className="h-3 w-3" /> 点击弹出高清大图
                    </span>
                  </button>

                  <div className="min-w-0 flex-1 space-y-2">
                    <span className="inline-block rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      扫码进官方微信交流群
                    </span>
                    <div className="text-sm font-extrabold text-slate-900">
                      实时蹲史低 · 避坑排雷 · 跑付撮合
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      群内同步最新 16688 低价现货、ZovoCard 开卡答疑、TTKey 测速额度与豆包 / Claude 跑付高价台。
                    </p>
                    <button
                      type="button"
                      onClick={() => setQrZoom(true)}
                      className="w-full rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                    >
                      点击放大二维码扫码 →
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  {info.wechatId && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                      <div>
                        <span className="text-slate-500">站长微信：</span>
                        <strong className="font-mono text-slate-900">{info.wechatId}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyVal("wechat", info.wechatId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-100"
                      >
                        {copiedKey === "wechat" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedKey === "wechat" ? "已复制" : "复制微信号"}
                      </button>
                    </div>
                  )}

                  {info.qqGroup && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                      <div>
                        <span className="text-slate-500">官方 QQ 群：</span>
                        <strong className="font-mono text-slate-900">{info.qqGroup}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyVal("qq", info.qqGroup)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-100"
                      >
                        {copiedKey === "qq" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedKey === "qq" ? "已复制" : "复制群号"}
                      </button>
                    </div>
                  )}

                  {tgUserClean && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                      <div>
                        <span className="text-slate-500">Telegram：</span>
                        <strong className="font-mono text-slate-900">@{tgUserClean}</strong>
                      </div>
                      <a
                        href={info.telegramGroup || `https://t.me/${tgUserClean}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-2.5 py-1 font-bold text-white hover:bg-blue-800"
                      >
                        直达 TG <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}

                  {info.contactEmail && (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                      <div>
                        <span className="text-slate-500">联系邮箱：</span>
                        <strong className="font-mono text-slate-900">{info.contactEmail}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyVal("email", info.contactEmail)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-100"
                      >
                        {copiedKey === "email" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedKey === "email" ? "已复制" : "复制邮箱"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  const qrLightboxNode =
    qrZoom && mounted
      ? createPortal(
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
            onClick={() => setQrZoom(false)}
          >
            <div
              className="qr-pop w-[92vw] max-w-[460px] rounded-2xl bg-white p-5 text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-700">
                  手机微信扫一扫加入官方群
                </span>
                <button
                  type="button"
                  onClick={() => setQrZoom(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  aria-label="关闭大图"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrSrc}
                alt="查AI价官方微信群高清二维码"
                className="mx-auto block max-h-[72vh] w-full max-w-[400px] rounded-xl border border-slate-200 object-contain"
              />
              <p className="mt-3 text-xs text-slate-500">
                无法扫码可加站长微信 <strong className="font-mono text-slate-900">{info.wechatId}</strong> 拉群 · 点击空白处或按 ESC 关闭
              </p>
            </div>
          </div>,
          document.body
        )
      : null;

  if (variant === "floating") {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="hidden md:inline-flex fixed right-5 bottom-5 z-50 items-center gap-2 rounded-full border border-white/15 bg-slate-950 px-4 py-2.5 text-xs font-bold text-white shadow-xl hover:bg-slate-800 hover:-translate-y-0.5 transition"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>联系我们 · 加群</span>
        </button>
        {modalNode}
        {qrLightboxNode}
      </>
    );
  }

  if (variant === "footer") {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
        >
          <MessageSquare className="h-3.5 w-3.5 text-blue-700" />
          联系我们 / 微信交流群
        </button>
        {modalNode}
        {qrLightboxNode}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-800 transition"
      >
        <MessageSquare className="h-3.5 w-3.5" />
        <span>联系我们</span>
      </button>
      {modalNode}
      {qrLightboxNode}
    </>
  );
}
