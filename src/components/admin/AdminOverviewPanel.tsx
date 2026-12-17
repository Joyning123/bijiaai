"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  Cpu,
  CreditCard,
  Database,
  ExternalLink,
  FileText,
  MousePointerClick,
  RefreshCw,
  Store,
} from "lucide-react";

export interface OverviewPayload {
  kpis: {
    enabledSources: number;
    failedSources: number;
    zeroOfferSources: number;
    totalOffers: number;
    inStockOffers: number;
    skuCount: number;
    enabledRelays: number;
    offlineRelays: number;
    pendingSubmissions: number;
    approvedSubmissions: number;
    expiringSubmissions: number;
    articleCount: number;
    clicksToday: number;
    clicks7dTotal: number;
    funnel7d: { vcard: number; relay: number; official_shop: number; offer: number };
    relayAllTimeClicks: number;
  };
  alerts: {
    failedSourceSamples: Array<{ id: string; name: string; error: string | null }>;
    offlineRelays: Array<{ id: string; name: string }>;
    expiringSubmissions: Array<{ id: string; shopName: string; expiresAt: string | null }>;
  };
  topProducts: Array<{ id: string; slug: string; name: string; brand: string; clicks: number; offers: number }>;
  topTargets7d: Array<{ kind: string; targetId: string; targetName: string; clicks: number }>;
  topRelaysAllTime: Array<{ id: string; name: string; onlineStatus: string; latencyMs: number; clickCount: number; isFeatured: boolean }>;
  runtime: { dbSizeMb: number; rssMb: number; uptimeHours: number };
}

export function AdminOverviewPanel({
  adminToken,
  onNavigate,
}: {
  adminToken: string;
  onNavigate: (tab: "overview" | "submissions" | "articles" | "scrapers" | "relays" | "skus" | "paofu" | "rss" | "contacts" | "seo") => void;
}) {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadOverview() {
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (adminToken.trim()) headers["x-admin-token"] = adminToken.trim();
      const res = await fetch("/api/admin/overview", { headers });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading && !data) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        正在加载实时经营与转化大盘...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        加载大盘数据失败，请点击刷新重试。
      </div>
    );
  }

  const { kpis, alerts, topProducts, topTargets7d, topRelaysAllTime, runtime } = data;
  const kindLabel: Record<string, string> = {
    vcard: "ZovoCard 虚拟卡",
    relay: "API 中转站",
    official_shop: "官方收录展位",
    offer: "担保商品报价",
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-950 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-600" />
            经营数据与变现转化总览
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            实时聚合站内外链点击归因、收录展位带量、241 店健康状态与容器运行指标
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          刷新实时数据
        </button>
      </div>

      {/* Actionable Alerts */}
      {(kpis.pendingSubmissions > 0 ||
        kpis.expiringSubmissions > 0 ||
        kpis.offlineRelays > 0 ||
        kpis.failedSources > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {kpis.pendingSubmissions > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs">
              <div className="font-bold text-amber-950 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                有 {kpis.pendingSubmissions} 条商家收录投稿待审核！
              </div>
              <button
                type="button"
                onClick={() => onNavigate("submissions")}
                className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700"
              >
                去审核 →
              </button>
            </div>
          )}
          {kpis.expiringSubmissions > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs">
              <div className="font-bold text-rose-900 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                有 {kpis.expiringSubmissions} 个合作展位 7 天内到期：{alerts.expiringSubmissions.map((e) => e.shopName).join("、")}
              </div>
              <button
                type="button"
                onClick={() => onNavigate("submissions")}
                className="shrink-0 rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700"
              >
                管理展位
              </button>
            </div>
          )}
          {kpis.failedSources > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-xs">
              <div className="font-bold text-orange-950">
                ⚠️ {kpis.failedSources} 家采集店报错 · {kpis.zeroOfferSources} 家当前 0 报价
              </div>
              <button
                type="button"
                onClick={() => onNavigate("scrapers")}
                className="shrink-0 rounded-lg bg-orange-600 px-3 py-1.5 font-bold text-white hover:bg-orange-700"
              >
                一键清洗
              </button>
            </div>
          )}
          {kpis.offlineRelays > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-300 bg-slate-100 px-4 py-3 text-xs">
              <div className="font-bold text-slate-800">
                ⚡ {kpis.offlineRelays} 家 API 中转站探活离线（{alerts.offlineRelays.map((r) => r.name).join("、")}）
              </div>
              <button
                type="button"
                onClick={() => onNavigate("relays")}
                className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 font-bold text-white hover:bg-slate-800"
              >
                去测速
              </button>
            </div>
          )}
        </div>
      )}

      {/* Top 4 Business KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <MousePointerClick className="h-3.5 w-3.5 text-blue-600" />
            外链点击（今日 / 7日）
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-950 tnum">
            {kpis.clicksToday} <span className="text-sm font-bold text-slate-400">/ {kpis.clicks7dTotal}</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">中转历史累计 {kpis.relayAllTimeClicks} 次</div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("submissions")}
          className="text-left rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-2xs hover:border-amber-400 transition"
        >
          <span className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-amber-600" />
            官方认证收录展位
          </span>
          <span className="block mt-1.5 text-2xl font-extrabold text-slate-950 tnum">
            {kpis.approvedSubmissions} <span className="text-sm font-bold text-amber-700">待审 {kpis.pendingSubmissions}</span>
          </span>
          <span className="block mt-1 text-[11px] text-slate-500">近7日展位点击 {kpis.funnel7d.official_shop} 次</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("scrapers")}
          className="text-left rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-slate-300 transition"
        >
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Store className="h-3.5 w-3.5 text-emerald-600" />
            在营担保店 / 实时现货
          </span>
          <span className="block mt-1.5 text-2xl font-extrabold text-emerald-700 tnum">
            {kpis.enabledSources} <span className="text-sm font-bold text-slate-500">/ {kpis.inStockOffers}</span>
          </span>
          <span className="block mt-1 text-[11px] text-slate-500">
            总报价 {kpis.totalOffers} · 0报价店 {kpis.zeroOfferSources}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("articles")}
          className="text-left rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-slate-300 transition"
        >
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-indigo-600" />
            SEO 内容库 / 标准 SKU
          </span>
          <span className="block mt-1.5 text-2xl font-extrabold text-slate-950 tnum">
            {kpis.articleCount} 篇 <span className="text-sm font-bold text-slate-400">/ {kpis.skuCount} SKU</span>
          </span>
          <span className="block mt-1 text-[11px] text-slate-500">中转 {kpis.enabledRelays} 家 · 点此管理文章</span>
        </button>
      </div>

      {/* Monetization Funnel Strip (7 Days) */}
      <section className="rounded-2xl border border-slate-200 bg-slate-950 text-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-extrabold">💰 变现转化通道（近 7 天实时归因统计）</div>
          <span className="text-[11px] text-slate-400">
            自动追踪 /go/vcard/zovocard · /go/relay/* · /go/shop/* · /go/* 真实点击
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <CreditCard className="h-3.5 w-3.5 text-amber-400" /> ZovoCard 虚拟卡 (FM2RZZUF)
            </div>
            <div className="mt-1 text-2xl font-extrabold text-amber-300 tnum">{kpis.funnel7d.vcard}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <Cpu className="h-3.5 w-3.5 text-emerald-400" /> TTKey / API 中转跳转
            </div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-300 tnum">{kpis.funnel7d.relay}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <Award className="h-3.5 w-3.5 text-sky-400" /> 官方收录展位点击
            </div>
            <div className="mt-1 text-2xl font-extrabold text-sky-300 tnum">{kpis.funnel7d.official_shop}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <Store className="h-3.5 w-3.5 text-violet-400" /> 担保卡网商品跳转
            </div>
            <div className="mt-1 text-2xl font-extrabold text-violet-300 tnum">{kpis.funnel7d.offer}</div>
          </div>
        </div>
      </section>

      {/* Rankings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-950">🔥 热门 SKU 报价与点击榜</h3>
            <button
              type="button"
              onClick={() => onNavigate("skus")}
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              管理 20 SKU →
            </button>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {topProducts.map((p, i) => (
              <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-2">
                  <span className="w-5 text-center font-mono font-bold text-slate-400">{i + 1}</span>
                  <a
                    href={`/products/${p.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-slate-900 hover:text-blue-600 truncate"
                  >
                    {p.name}
                  </a>
                </div>
                <div className="shrink-0 flex items-center gap-3 tnum">
                  <span className="text-slate-500">{p.offers} 报价</span>
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 font-bold text-blue-700">
                    {p.clicks} 点击
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-950">🏆 近 7 天最受关注的外链目标 &amp; 中转榜</h3>
            <button
              type="button"
              onClick={() => onNavigate("relays")}
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              中转管理 →
            </button>
          </div>
          {topTargets7d.length > 0 ? (
            <div className="divide-y divide-slate-100 text-xs">
              {topTargets7d.slice(0, 8).map((t, i) => (
                <div key={`${t.kind}-${t.targetId}-${i}`} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 shrink-0">
                      {kindLabel[t.kind] || t.kind}
                    </span>
                    <span className="font-bold text-slate-900 truncate">{t.targetName}</span>
                  </div>
                  <span className="shrink-0 font-extrabold text-emerald-700 tnum">{t.clicks} 次</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {topRelaysAllTime.map((r) => (
                <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="font-bold text-slate-900 truncate">{r.name}</span>
                    {r.isFeatured && (
                      <span className="rounded bg-blue-600 px-1.5 py-0 text-[10px] font-bold text-white">#1</span>
                    )}
                  </div>
                  <div className="shrink-0 flex items-center gap-2 tnum">
                    <span className="text-emerald-600">{r.latencyMs}ms</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                      累计 {r.clickCount} 点击
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Runtime Health Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4 tnum">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Activity className="h-3.5 w-3.5 text-emerald-600" /> Node 内存占用：<strong>{runtime.rssMb} MB</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Database className="h-3.5 w-3.5 text-blue-600" /> SQLite 体积：<strong>{runtime.dbSizeMb} MB</strong>
          </span>
          <span>容器连续运行：<strong>{runtime.uptimeHours} 小时</strong></span>
        </div>
        <a
          href="/shops"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-bold text-blue-700 hover:underline"
        >
          前台查看收录专区 <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
