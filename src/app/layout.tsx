import type { Metadata, Viewport } from "next";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  Coins,
  Cpu,
  Megaphone,
  PlusCircle,
  Radar,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ContactWidget } from "@/components/ContactWidget";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import "./globals.css";

const defaultSiteName = process.env.NEXT_PUBLIC_SITE_NAME || "AI 价格雷达 (AIRadar)";

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: `${defaultSiteName} - AI 订阅实时比价、跑付收量行情与综合避坑指南`,
    template: `%s | ${defaultSiteName}`,
  },
  description:
    "实时聚合 Gemini Pro、Claude Max/Pro、ChatGPT Plus、Cursor Pro 等 AI 订阅多卡网现货底价，汇总闲置额度跑付收量号台报价，并提供全球低价区汇率与综合 AI 资讯指南。",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const setting = await prisma.siteSetting
    .upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    })
    .catch(() => ({
      siteName: "AI 价格雷达",
      telegramUser: "@airadar_admin",
      telegramGroup: "https://t.me/airadar_official",
      qqGroup: "645070979",
      wechatId: "AIRadar_Service",
      wechatQrUrl: "",
      contactEmail: "bd@airadar.cc",
      contactNote: "",
      announcement: "",
    }));

  const contactInfo = {
    telegramUser: setting.telegramUser,
    telegramGroup: setting.telegramGroup,
    qqGroup: setting.qqGroup,
    wechatId: setting.wechatId,
    wechatQrUrl: setting.wechatQrUrl,
    contactEmail: setting.contactEmail,
    contactNote: setting.contactNote,
  };

  return (
    <html lang="zh-CN">
      <body className="min-h-screen flex flex-col bg-slate-50 pb-16 md:pb-0 text-slate-900 antialiased overflow-x-hidden">
        {/* 顶部清爽公告条 */}
        {setting.announcement && (
          <div className="border-b border-blue-100 bg-blue-50/90 px-4 py-1.5 text-xs text-blue-900">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <div className="flex items-center gap-2 truncate">
                <Megaphone className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                <span className="truncate font-medium">{setting.announcement}</span>
              </div>
              <span className="hidden sm:inline shrink-0 text-[11px] font-semibold text-blue-700">
                客服微信: {setting.wechatId} · 客服QQ: {setting.qqGroup}
              </span>
            </div>
          </div>
        )}

        {/* 顶部明亮白底毛玻璃主导航栏 */}
        <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs group-hover:bg-blue-700 transition">
                <Radar className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold tracking-tight text-slate-900 text-base">
                    {setting.siteName || "AI 价格雷达"}
                  </span>
                  <span className="hidden lg:inline rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    比价 · 跑付 · 资讯
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 hidden md:block">
                  多卡网现货底价 · 闲置额度跑付收量 · AI 综合资讯
                </p>
              </div>
            </Link>

            <nav className="flex items-center gap-1.5 text-xs sm:text-sm">
              <Link
                href="/"
                className="hidden md:flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition"
              >
                <Activity className="h-4 w-4 text-emerald-600" />
                <span>订阅比价</span>
              </Link>
              <Link
                href="/relays"
                className="hidden md:flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition"
              >
                <Cpu className="h-4 w-4 text-blue-600" />
                <span>API 中转</span>
              </Link>
              <Link
                href="/paofu"
                className="hidden md:flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition"
              >
                <Coins className="h-4 w-4 text-amber-500" />
                <span>跑付收量</span>
              </Link>
              <Link
                href="/guides"
                className="hidden md:flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition"
              >
                <BookOpen className="h-4 w-4 text-blue-600" />
                <span>AI 资讯与避坑</span>
              </Link>
              <Link
                href="/submit"
                className="flex items-center gap-1 rounded-lg border border-slate-200 md:border-transparent bg-slate-50 md:bg-transparent px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950 transition"
              >
                <PlusCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-500" />
                <span className="md:hidden">入驻</span>
                <span className="hidden md:inline">申请收录</span>
              </Link>

              <ContactWidget info={contactInfo} variant="header" />
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        {/* 右下角全局悬浮客服按钮 + 手机端固定底部导航栏 */}
        <ContactWidget info={contactInfo} variant="floating" />
        <MobileBottomNav />

        {/* 明亮清爽页脚 */}
        <footer className="mt-16 border-t border-slate-200 bg-white py-10 text-xs text-slate-500">
          <div className="mx-auto max-w-6xl px-4 space-y-6">
            <div className="grid gap-6 sm:grid-cols-4 border-b border-slate-100 pb-6">
              <div className="space-y-2">
                <div className="font-extrabold text-slate-900 text-sm">
                  {setting.siteName || "AI 价格雷达"}
                </div>
                <p className="text-slate-500 leading-relaxed">
                  一站式 AI 订阅卡网实时去噪比价、API 中转延迟监测、闲置额度跑付收量看板与综合 AI 选品资讯终端。
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-slate-800">官方交流群与商务联系</div>
                <div>客服/合作微信：<strong className="text-slate-800">{setting.wechatId}</strong></div>
                <div>站长 Telegram：<strong className="text-slate-800">{setting.telegramUser}</strong></div>
                {setting.telegramGroup && (
                  <div>
                    TG 联系通道：
                    <a
                      href={setting.telegramGroup}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 font-medium hover:underline ml-1"
                    >
                      点击直连
                    </a>
                  </div>
                )}
                <div>站长客服 QQ：<strong className="text-slate-800">{setting.qqGroup}</strong></div>
                <div>商务邮箱：{setting.contactEmail}</div>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-slate-800">微信扫码加入官方群</div>
                <div className="inline-flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={setting.wechatQrUrl || "/wechat-group-qr.jpg"}
                    alt="查AI价官方微信群二维码"
                    className="h-28 w-28 rounded-lg object-contain bg-white p-1"
                  />
                  <span className="mt-1 text-[11px] font-semibold text-emerald-700">
                    查AI价.com 实时比价交流群
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-slate-800">快捷导航与 SEO 索引</div>
                <div className="flex flex-col gap-1.5">
                  <Link href="/" className="hover:text-blue-600">
                    AI 订阅实时底价雷达
                  </Link>
                  <Link href="/relays" className="hover:text-blue-600">
                    AI API 中转站实时探活与倍率比价榜
                  </Link>
                  <Link href="/paofu" className="hover:text-blue-600">
                    闲置额度跑付收量行情板
                  </Link>
                  <Link href="/guides" className="hover:text-blue-600">
                    综合 AI 快讯与买前避坑指南
                  </Link>
                  <Link href="/submit" className="hover:text-blue-600">
                    发卡商家 / 跑付号台免费入驻提交
                  </Link>
                  <Link href="/sitemap.xml" className="hover:text-blue-600">
                    Sitemap.xml (搜索引擎索引)
                  </Link>
                </div>
              </div>
            </div>

            <p className="leading-relaxed text-slate-500">
              免责声明：本站仅自动聚合公开可见的市场价格快照、跑付收量报价与官方汇率基准，
              <strong className="text-slate-700 font-semibold">
                不售卖任何账号、不代收款项、不为任何第三方发卡渠道或号台做信用担保
              </strong>
              。第三方成品号、代充及跑付合作存在官方风控封号或售后限制风险，请在合作或付款前自行核实对方规则。
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
