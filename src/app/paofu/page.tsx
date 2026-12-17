import type { Metadata } from "next";
import { Coins, HelpCircle, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";
import { PaofuClientBoard } from "@/components/PaofuClientBoard";

export const metadata: Metadata = {
  title: "跑付收量与AI账号托管出租 - 豆包免密扫码出租 & Claude Max / Gemini 额度变现",
  description:
    "实时汇总全网豆包账号免密扫码托管出租（JEECASH 任务结算随时提现）、Claude Max 5x/20x 与 Gemini Pro/Ultra 跑付号台收量单价及 24H 结算对比。",
};

export const dynamic = "force-dynamic";

export default async function PaofuPage() {
  const [boards, settingRaw] = await cachedQuery("paofu:list", 60_000, () =>
    Promise.all([
      prisma.paofuBoard.findMany({
        orderBy: [{ sortOrder: "asc" }, { unitPriceCny: "desc" }],
      }),
      prisma.siteSetting.findUnique({ where: { id: "default" } }),
    ])
  );
  const setting = settingRaw ?? {
    id: "default",
    siteName: "查AI价",
    telegramUser: "@Jojo886",
    telegramGroup: "https://t.me/Jojo886",
    qqGroup: "3474338815",
    wechatId: "Chuanxi0099",
    wechatQrUrl: "/wechat-group-qr.jpg",
    contactEmail: "bd@chaaijia.com",
    contactNote: "",
    announcement: "",
  };

  const activeCount = boards.filter((b) => b.status === "收量中").length;
  const serializedBoards = boards.map((b) => ({
    ...b,
    updatedAt: b.updatedAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-10">
      {/* 清爽浅色 Hero（贴近 paofu.one 干净白底风格） */}
      <section className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-slate-50 to-emerald-50/40 p-6 sm:p-10 space-y-6 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-semibold text-emerald-700">
            <Coins className="h-3.5 w-3.5" />
            当前公开号台 {boards.length} 家 · {activeCount} 个号台正在收量
          </span>
          <span className="rounded-full bg-slate-100 border border-slate-200 px-3 py-1 font-medium text-slate-600">
            豆包免密扫码出租 · Coding / 跑付多台可选 · 随时提现
          </span>
        </div>

        <div className="space-y-2 max-w-3xl">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            闲置 AI 账号出租托管 & 订阅额度高价跑付板
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            支持普通豆包账号免密扫码托管出租赚取任务收益，同时实时汇总 Claude Max / Gemini Ultra 各跑付号台每刀人民币回收单价与结算要求。
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 pt-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <span className="text-xs font-bold text-emerald-600">01 · 查看当前号台</span>
            <p className="mt-1 text-xs text-slate-500">
              按 Claude / Gemini / OpenAI 分组浏览公开收量单价与实时收量状态。
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <span className="text-xs font-bold text-blue-600">02 · 核对模型与套餐</span>
            <p className="mt-1 text-xs text-slate-500">
              确认你手里的账号属于 Pro、Team、Max 5x/20x 还是带反重力 RT 资格号。
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <span className="text-xs font-bold text-amber-600">03 · 扫码进群对接上车</span>
            <p className="mt-1 text-xs text-slate-500">
              点击卡片一键复制报号模板，扫码进【查AI价交流群】或联系客服快速对接上台结算。
            </p>
          </div>
        </div>
      </section>

      <PaofuClientBoard
        boards={serializedBoards}
        ownerContacts={{
          telegramUser: setting.telegramUser,
          telegramGroup: setting.telegramGroup,
          qqGroup: setting.qqGroup,
          wechatId: setting.wechatId,
        }}
      />

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-2xs">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-blue-600" />
            跑付常见问题（新手必读）
          </h2>
          <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
            <div>
              <strong className="text-slate-900 block">1. 报价里的「¥3.8 / 刀」是什么意思？</strong>
              指你的订阅账号接入号台流量池后，每跑出等价于官方 API <b>$1 美元</b> 的 Token 消耗量，号台向你结算 <b>¥3.8 元人民币</b>（通常支持 USDT、支付宝或口令红包）。
            </div>
            <div>
              <strong className="text-slate-900 block">2. Coding 池和蒸馏池有什么区别？</strong>
              <b>Coding 专线</b>下游是真实程序员在 Cursor / Claude Code 里写代码，请求频率自然、账号存活率高；<b>蒸馏池</b>并发猛、消化额度极快，但更容易触发官方速率限制或封号。
            </div>
            <div>
              <strong className="text-slate-900 block">3. 联系对接时要准备什么信息？</strong>
              直接点击号台卡片上的【复制信息】，填上你的套餐档位（如 Claude Max 20x）、剩余天数和账号数量即可快速核验上机。
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6 space-y-3">
          <h2 className="text-base font-extrabold text-amber-900 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            账号风控与结算安全提醒
          </h2>
          <ul className="space-y-2.5 text-xs text-amber-900/90 list-disc pl-4 leading-relaxed">
            <li>
              将个人订阅额度共享给第三方接入在 OpenAI / Anthropic / Google 服务条款中属于限制行为，存在账号被封禁或掉订阅风险，<b>切勿使用存有重要私人邮件或生产资料的主账号参与跑付</b>。
            </li>
            <li>
              首次与陌生号台合作建议<b>先上 1~2 个小号测试日结回款速度</b>，做到“当日跑量、当日提现落袋”，避免累计大额未结款项。
            </li>
            <li>
              本站仅客观汇总市场各号台公开收量行情，不代管号主凭证与资金。若发现某号台拖欠结算或报价失实，请立即通过右上角【客服 / 交流群】向站长举报下架！
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
