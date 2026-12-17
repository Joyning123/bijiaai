"use client";

import { useEffect, useState } from "react";
import { classifyShopPlatform, type ShopGroupType } from "@/lib/pricing";
import { AdminOverviewPanel } from "@/components/admin/AdminOverviewPanel";
import { AdminShowcasePanel, type AdminSubmissionRow } from "@/components/admin/AdminShowcasePanel";
import { AdminArticlesPanel } from "@/components/admin/AdminArticlesPanel";
import {
  Check,
  Coins,
  Cpu,
  Edit3,
  KeyRound,
  Layers,
  MessageSquare,
  Play,
  Plus,
  RefreshCw,
  Rss,
  Save,
  Search,
  Trash2,
  Award,
  BarChart3,
  FileText,
  LogOut,
  Menu,
  Rocket,
  X,
} from "lucide-react";

interface SourceRow {
  id: string;
  name: string;
  baseUrl: string;
  scrapeUrl: string;
  adapterType: string;
  scrapeConfig: string | null;
  affParam: string | null;
  merchantContact: string | null;
  enabled: boolean;
  lastStatus: string;
  lastError: string | null;
  _count: { offers: number };
}

interface RssFeedRow {
  id: string;
  name: string;
  url: string;
  category: string;
  enabled: boolean;
  lastCollectedAt: string | null;
}

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  officialPriceCny: number;
  keywords: string;
  excludeKeywords: string;
  summary: string;
  _count: { offers: number };
}

interface ApiRelayRow {
  id: string;
  name: string;
  baseUrl: string;
  probeUrl: string;
  rechargeRateCny: number;
  claudeRatio: number;
  gptRatio: number;
  geminiRatio: number;
  modelsSupported: string;
  channelSource: string;
  freeCreditNote: string | null;
  affInviteParam: string | null;
  contact: string | null;
  isFeatured: boolean;
  onlineStatus: string;
  latencyMs: number;
  uptimePct: number;
  enabled: boolean;
}

interface PaofuRow {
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
  targetUrl?: string | null;
  contact: string;
}

interface SubmissionRow {
  id: string;
  subType: string;
  shopName: string;
  shopUrl: string;
  templateType: string;
  contact: string;
  note: string | null;
  status: string;
  createdAt?: string;
}

interface CollectLogRow {
  id: string;
  taskType: string;
  targetName: string;
  adapterUsed: string;
  status: string;
  message: string;
  durationMs: number;
  createdAt: string;
}

interface DryRunItem {
  rawTitle: string;
  priceCny: number;
  inStock: boolean;
  stockCount: number | null;
  matchedSlug: string | null;
  isBait: boolean;
  baitReason: string | null;
}

export function AdminConsoleClient() {
  const [adminToken, setAdminToken] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [authError, setAuthError] = useState("");
  const [activeTab, setActiveTab] = useState<
    "overview" | "submissions" | "articles" | "scrapers" | "relays" | "rss" | "skus" | "paofu" | "contacts" | "seo"
  >("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [msg, setMsg] = useState<string>("");
  const [busy, setBusy] = useState(false);

  // 全量数据状态
  const [sources, setSources] = useState<SourceRow[]>([]);
  const [relays, setRelays] = useState<ApiRelayRow[]>([]);
  const [rssFeeds, setRssFeeds] = useState<RssFeedRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [paofuBoards, setPaofuBoards] = useState<PaofuRow[]>([]);
  const [submissions, setSubmissions] = useState<AdminSubmissionRow[]>([]);
  const [logs, setLogs] = useState<CollectLogRow[]>([]);

  // 1. 联系方式与全局抓取插件配置
  const [siteName, setSiteName] = useState("AI 价格雷达");
  const [wechatId, setWechatId] = useState("AIRadar_Service");
  const [wechatQrUrl, setWechatQrUrl] = useState("");
  const [telegramUser, setTelegramUser] = useState("@airadar_admin");
  const [telegramGroup, setTelegramGroup] = useState("https://t.me/airadar_official");
  const [qqGroup, setQqGroup] = useState("645070979");
  const [contactEmail, setContactEmail] = useState("bd@airadar.cc");
  const [contactNote, setContactNote] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [autoCollectEnabled, setAutoCollectEnabled] = useState(true);
  const [autoCollectMinutes, setAutoCollectMinutes] = useState(20);
  const [firecrawlApiKey, setFirecrawlApiKey] = useState("");
  const [firecrawlBaseUrl, setFirecrawlBaseUrl] = useState("https://api.firecrawl.dev");
  const [llmApiKey, setLlmApiKey] = useState("");
  const [llmApiBaseUrl, setLlmApiBaseUrl] = useState("https://api.deepseek.com/v1");
  const [llmModel, setLlmModel] = useState("deepseek-chat");

  // 2. 发卡网抓取源配置（支持新增 & 编辑现有源 & 自定义 CSS 选择器）
  const [editingSourceId, setEditingSourceId] = useState<string | null>(null);
  const [shopName, setShopName] = useState("新源头卡网");
  const [testUrl, setTestUrl] = useState("http://localhost:3080/api/mock-shop");
  const [adapterType, setAdapterType] = useState("auto");
  const [itemSelector, setItemSelector] = useState(".goods-card");
  const [titleSelector, setTitleSelector] = useState(".goods-title");
  const [priceSelector, setPriceSelector] = useState(".price");
  const [stockSelector, setStockSelector] = useState(".stock");
  const [affParam, setAffParam] = useState("aff=airadar");
  const [merchantContact, setMerchantContact] = useState("");
  const [dryRunItems, setDryRunItems] = useState<DryRunItem[] | null>(null);
  const [sourceGroupFilter, setSourceGroupFilter] = useState<"ALL" | ShopGroupType>("ALL");
  const [sourceSearch, setSourceSearch] = useState("");

  // 3. RSS 抓取源配置
  const [newRssName, setNewRssName] = useState("");
  const [newRssUrl, setNewRssUrl] = useState("");
  const [newRssCategory, setNewRssCategory] = useState("海外AI快讯");
  const [dailyBriefing, setDailyBriefing] = useState("");

  // 4. 标准商品 SKU 配置
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [skuSlug, setSkuSlug] = useState("");
  const [skuName, setSkuName] = useState("");
  const [skuBrand, setSkuBrand] = useState("Gemini");
  const [skuCategory, setSkuCategory] = useState("成品号 / 代充");
  const [skuOfficialPrice, setSkuOfficialPrice] = useState("145");
  const [skuKeywords, setSkuKeywords] = useState("");
  const [skuExclude, setSkuExclude] = useState("");
  const [skuSummary, setSkuSummary] = useState("");

  // 5. 跑付号台配置（支持新增 & 编辑联系方式/报价）
  const [editingPaofuId, setEditingPaofuId] = useState<string | null>(null);
  const [pfPlatform, setPfPlatform] = useState("Claude");
  const [pfName, setPfName] = useState("");
  const [pfPriceSummary, setPfPriceSummary] = useState("OP ¥3.6/刀 · 随时结");
  const [pfUnitPrice, setPfUnitPrice] = useState("3.6");
  const [pfSettlement, setPfSettlement] = useState("24H 随时结算 · USDT/支付宝");
  const [pfPlans, setPfPlans] = useState("Pro, Team, Max 5x, Max 20x");
  const [pfTargetUrl, setPfTargetUrl] = useState("");
  const [pfContact, setPfContact] = useState("");
  const [pfRequirement, setPfRequirement] = useState("");

  // 5.5 API 中转站配置表单
  const [editingRelayId, setEditingRelayId] = useState<string | null>(null);
  const [rlName, setRlName] = useState("");
  const [rlBaseUrl, setRlBaseUrl] = useState("");
  const [rlProbeUrl, setRlProbeUrl] = useState("");
  const [rlRate, setRlRate] = useState("2.0");
  const [rlClaudeRatio, setRlClaudeRatio] = useState("1.0");
  const [rlGptRatio, setRlGptRatio] = useState("1.0");
  const [rlGeminiRatio, setRlGeminiRatio] = useState("1.0");
  const [rlModels, setRlModels] = useState("Claude, GPT, Gemini, DeepSeek");
  const [rlSource, setRlSource] = useState("官转直连 / 企业高防混池");
  const [rlFreeNote, setRlFreeNote] = useState("注册送 $0.5 测速金");
  const [rlAff, setRlAff] = useState("");
  const [rlContact, setRlContact] = useState("");
  const [rlFeatured, setRlFeatured] = useState(false);

  async function loadAll(token = adminToken, viaCookie = false) {
    const cleanTok = (token || "").trim();
    if (!viaCookie && !cleanTok) {
      const sessRes = await fetch("/api/admin/session").catch(() => null);
      const sess = sessRes && sessRes.ok ? await sessRes.json() : null;
      if (!sess?.authenticated) {
        setUnlocked(false);
        setAuthChecking(false);
        return;
      }
    }
    const headers: Record<string, string> = {};
    if (cleanTok) headers["x-admin-token"] = cleanTok;
    const [rSources, rRelays, rRss, rProds, rPaofu, rSubs, rSettings, rLogs] = await Promise.all([
      fetch("/api/sources", { headers }),
      fetch("/api/relays", { headers }),
      fetch("/api/rss-feeds", { headers }),
      fetch("/api/products", { headers }),
      fetch("/api/paofu", { headers }),
      fetch("/api/submissions", { headers }),
      fetch("/api/settings", { headers }),
      fetch("/api/collect", { headers }),
    ]);

    if (!rSubs.ok) {
      setUnlocked(false);
      setAuthChecking(false);
      if (cleanTok) setAuthError("管理口令不正确，请核对后重新输入");
      return;
    }
    setAuthError("");
    setUnlocked(true);
    setAuthChecking(false);
    setSubmissions((await rSubs.json()).submissions || []);

    if (rSources.ok) setSources((await rSources.json()).sources || []);
    if (rRelays.ok) setRelays((await rRelays.json()).relays || []);
    if (rRss.ok) setRssFeeds((await rRss.json()).feeds || []);
    if (rProds.ok) setProducts((await rProds.json()).products || []);
    if (rPaofu.ok) setPaofuBoards((await rPaofu.json()).boards || []);
    if (rLogs.ok) setLogs((await rLogs.json()).logs || []);
    fetch("/api/seo-push", { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.briefing) setDailyBriefing(d.briefing);
      })
      .catch(() => null);
    if (rSettings.ok) {
      const s = (await rSettings.json()).setting;
      if (s) {
        setSiteName(s.siteName || "");
        setWechatId(s.wechatId || "");
        setWechatQrUrl(s.wechatQrUrl || "");
        setTelegramUser(s.telegramUser || "");
        setTelegramGroup(s.telegramGroup || "");
        setQqGroup(s.qqGroup || "");
        setContactEmail(s.contactEmail || "");
        setContactNote(s.contactNote || "");
        setAnnouncement(s.announcement || "");
        setAutoCollectEnabled(Boolean(s.autoCollectEnabled));
        setAutoCollectMinutes(Number(s.autoCollectMinutes) || 20);
        setFirecrawlApiKey(s.firecrawlApiKey || "");
        setFirecrawlBaseUrl(s.firecrawlBaseUrl || "https://api.firecrawl.dev");
        setLlmApiKey(s.llmApiKey || "");
        setLlmApiBaseUrl(s.llmApiBaseUrl || "https://api.deepseek.com/v1");
        setLlmModel(s.llmModel || "deepseek-chat");
      }
    }
  }

  useEffect(() => {
    (async () => {
      if (typeof window !== "undefined") {
        setTestUrl(`${window.location.origin}/api/mock-shop`);
      }
      // 1. Try 7-day HttpOnly cookie session first
      const sessRes = await fetch("/api/admin/session").catch(() => null);
      const sess = sessRes && sessRes.ok ? await sessRes.json() : null;
      if (sess?.authenticated) {
        await loadAll("", true);
        return;
      }
      // 2. Fallback to saved token (legacy)
      let saved = "";
      if (typeof window !== "undefined") {
        saved = window.localStorage.getItem("airadar_admin_token") || "";
        if (saved) setAdminToken(saved);
      }
      if (saved) {
        await loadAll(saved);
      } else {
        setAuthChecking(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    const tok = adminToken.trim();
    if (!tok) {
      setAuthError("请输入站长管理口令");
      return;
    }
    const res = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: tok }),
    });
    if (!res.ok) {
      setAuthError("管理口令不正确，请核对后重新输入");
      return;
    }
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("airadar_admin_token");
    }
    await loadAll(tok, true);
  }

  async function handleLogout() {
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("airadar_admin_token");
    }
    setAdminToken("");
    setUnlocked(false);
  }

  async function handleBulkSourceAction(action: "disable_zero_offers" | "disable_failed" | "recollect_failed") {
    if (action !== "recollect_failed" && !window.confirm("确认执行批量清理停用操作？停用后可随时在下方重新启用。")) return;
    setBusy(true);
    try {
      const h: Record<string, string> = { "Content-Type": "application/json" };
      if (adminToken.trim()) h["x-admin-token"] = adminToken.trim();
      const res = await fetch("/api/sources/bulk", {
        method: "POST",
        headers: h,
        body: JSON.stringify({ action }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "批量操作失败");
      setMsg(`✅ ${d.message}`);
      await loadAll(adminToken, true);
    } catch (e) {
      setMsg(`❌ ${e instanceof Error ? e.message : "操作失败"}`);
    } finally {
      setBusy(false);
    }
  }

  function buildCustomConfigJson(): string | null {
    if (adapterType !== "custom_rule") return null;
    return JSON.stringify({
      itemSelector,
      titleSelector,
      priceSelector,
      stockSelector,
    });
  }

  // ========== 1. 保存全站联系方式与密钥 ==========
  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
        body: JSON.stringify({
          siteName,
          wechatId,
          wechatQrUrl,
          telegramUser,
          telegramGroup,
          qqGroup,
          contactEmail,
          contactNote,
          announcement,
          autoCollectEnabled,
          autoCollectMinutes,
          firecrawlApiKey,
          firecrawlBaseUrl,
          llmApiKey,
          llmApiBaseUrl,
          llmModel,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "保存失败");
      setMsg("✅ 全站联系方式、公告、定时抓取与插件密钥已保存生效！");
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : "保存失败"}`);
    } finally {
      setBusy(false);
    }
  }

  // ========== 2. 发卡网抓取配置：试抓 / 新增 / 编辑 / 单店重抓 ==========
  async function handleDryRun() {
    setBusy(true);
    setMsg("");
    setDryRunItems(null);
    try {
      const res = await fetch("/api/collect", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
        body: JSON.stringify({
          mode: "dry_run",
          scrapeUrl: testUrl,
          adapterType,
          scrapeConfig: buildCustomConfigJson(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "试抓失败");
      setDryRunItems(data.items || []);
      setMsg(
        `✅ 试抓取成功（使用引擎：${data.adapterUsed}）：提取到 ${
          (data.items || []).length
        } 条商品！确认无误后点击右侧保存即可加入定时巡检。`
      );
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : "试抓失败"}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSource() {
    setBusy(true);
    setMsg("");
    try {
      const method = editingSourceId ? "PUT" : "POST";
      const res = await fetch("/api/sources", {
        method,
        headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
        body: JSON.stringify({
          id: editingSourceId || undefined,
          name: shopName,
          baseUrl: testUrl,
          scrapeUrl: testUrl,
          adapterType,
          scrapeConfig: buildCustomConfigJson(),
          affParam,
          merchantContact,
          autoCollect: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "保存失败");

      if (editingSourceId) {
        await fetch("/api/collect", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
          body: JSON.stringify({ mode: "single", sourceId: editingSourceId }),
        });
      }

      setEditingSourceId(null);
      setMsg(`✅ 抓取源【${shopName}】配置已保存并同步最新商品！`);
      await loadAll();
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : "保存失败"}`);
    } finally {
      setBusy(false);
    }
  }

  function startEditSource(s: SourceRow) {
    setEditingSourceId(s.id);
    setShopName(s.name);
    setTestUrl(s.scrapeUrl);
    setAdapterType(s.adapterType);
    setAffParam(s.affParam || "");
    setMerchantContact(s.merchantContact || "");
    if (s.scrapeConfig) {
      try {
        const cfg = JSON.parse(s.scrapeConfig);
        setItemSelector(cfg.itemSelector || ".goods-card");
        setTitleSelector(cfg.titleSelector || ".goods-title");
        setPriceSelector(cfg.priceSelector || ".price");
        setStockSelector(cfg.stockSelector || ".stock");
      } catch {
        // ignore
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleCollectSingle(sourceId: string) {
    setBusy(true);
    setMsg("正在单独抓取该站点...");
    try {
      const res = await fetch("/api/collect", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
        body: JSON.stringify({ mode: "single", sourceId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "抓取失败");
      setMsg(`✅ 单站抓取完成，更新 ${data.updatedCount} 条报价！`);
      await loadAll();
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : "抓取失败"}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleCollectAll() {
    setBusy(true);
    setMsg("正在轮询抓取全部已启用渠道...");
    try {
      const res = await fetch("/api/collect", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
        body: JSON.stringify({ mode: "all" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "执行失败");
      setMsg(`✅ 全量巡检完成：共刷新 ${data.totalUpdated} 条报价！`);
      await loadAll();
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : "执行失败"}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleSource(s: SourceRow) {
    await fetch("/api/sources", {
      method: "PUT",
      headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
      body: JSON.stringify({ id: s.id, enabled: !s.enabled }),
    });
    await loadAll();
  }

  async function handleDeleteSource(id: string) {
    await fetch(`/api/sources?id=${id}`, {
      method: "DELETE",
      headers: { "x-admin-token": adminToken },
    });
    await loadAll();
  }

  // ========== 3. RSS 资讯源增删改与抓取 ==========
  async function handleAddRssFeed(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/rss-feeds", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
      body: JSON.stringify({ name: newRssName, url: newRssUrl, category: newRssCategory }),
    });
    if (res.ok) {
      setNewRssName("");
      setNewRssUrl("");
      setMsg("✅ 已添加新 RSS 资讯抓取源！");
      await loadAll();
    }
  }

  async function handleToggleRss(f: RssFeedRow) {
    await fetch("/api/rss-feeds", {
      method: "PUT",
      headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
      body: JSON.stringify({ id: f.id, enabled: !f.enabled }),
    });
    await loadAll();
  }

  async function handleDeleteRss(id: string) {
    await fetch(`/api/rss-feeds?id=${id}`, {
      method: "DELETE",
      headers: { "x-admin-token": adminToken },
    });
    await loadAll();
  }

  async function handleRunRssCollect() {
    setBusy(true);
    setMsg("正在从已启用的 RSS 源拉取最新 AI 资讯...");
    try {
      const res = await fetch("/api/collect", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
        body: JSON.stringify({ mode: "rss" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "抓取失败");
      setMsg(`✅ RSS 资讯抓取完成：新增 ${data.totalInserted} 篇资讯入库！`);
      await loadAll();
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : "抓取失败"}`);
    } finally {
      setBusy(false);
    }
  }

  // ========== 4. 标准商品 SKU 增改 ==========
  async function handleSaveSku(e: React.FormEvent) {
    e.preventDefault();
    const method = editingProductId ? "PUT" : "POST";
    const res = await fetch("/api/products", {
      method,
      headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
      body: JSON.stringify({
        id: editingProductId || undefined,
        slug: skuSlug,
        name: skuName,
        brand: skuBrand,
        category: skuCategory,
        officialPriceCny: parseFloat(skuOfficialPrice) || 145,
        keywords: skuKeywords,
        excludeKeywords: skuExclude,
        summary: skuSummary,
      }),
    });
    if (res.ok) {
      setEditingProductId(null);
      setSkuSlug("");
      setSkuName("");
      setSkuKeywords("");
      setSkuExclude("");
      setSkuSummary("");
      setMsg("✅ 标准商品 SKU 与归类关键词配置已保存！");
      await loadAll();
    }
  }

  function startEditProduct(p: ProductRow) {
    setEditingProductId(p.id);
    setSkuSlug(p.slug);
    setSkuName(p.name);
    setSkuBrand(p.brand);
    setSkuCategory(p.category);
    setSkuOfficialPrice(String(p.officialPriceCny));
    setSkuKeywords(p.keywords);
    setSkuExclude(p.excludeKeywords);
    setSkuSummary(p.summary);
  }

  // ========== 5. 跑付号台保存与编辑 ==========
  async function handleSavePaofu(e: React.FormEvent) {
    e.preventDefault();
    const method = editingPaofuId ? "PUT" : "POST";
    const res = await fetch("/api/paofu", {
      method,
      headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
      body: JSON.stringify({
        id: editingPaofuId || undefined,
        platform: pfPlatform,
        name: pfName,
        priceSummary: pfPriceSummary,
        unitPriceCny: parseFloat(pfUnitPrice) || 3.0,
        settlement: pfSettlement,
        plans: pfPlans,
        targetUrl: pfTargetUrl.trim() || null,
        contact: pfContact,
        requirement: pfRequirement,
      }),
    });
    if (res.ok) {
      setEditingPaofuId(null);
      setPfName("");
      setPfTargetUrl("");
      setPfContact("");
      setPfRequirement("");
      setMsg("✅ 跑付号台信息与对接联系方式已保存！");
      await loadAll();
    }
  }

  function startEditPaofu(b: PaofuRow) {
    setEditingPaofuId(b.id);
    setPfPlatform(b.platform);
    setPfName(b.name);
    setPfPriceSummary(b.priceSummary);
    setPfUnitPrice(String(b.unitPriceCny));
    setPfSettlement(b.settlement);
    setPfPlans(b.plans);
    setPfTargetUrl(b.targetUrl || "");
    setPfContact(b.contact);
    setPfRequirement(b.requirement);
  }

  async function handleTogglePaofuStatus(id: string, current: string) {
    const next = current === "收量中" ? "暂停收量" : "收量中";
    await fetch("/api/paofu", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
      body: JSON.stringify({ id, status: next }),
    });
    await loadAll();
  }

  async function handleDeletePaofu(id: string) {
    await fetch(`/api/paofu?id=${id}`, {
      method: "DELETE",
      headers: { "x-admin-token": adminToken },
    });
    await loadAll();
  }

  async function handleReviewSubmission(id: string, action: "approve" | "reject") {
    const res = await fetch("/api/submissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) {
      setMsg(action === "approve" ? "✅ 已批准该入驻申请并自动写入前台目录！" : "已驳回该申请。");
    } else {
      setMsg("❌ 审批失败，请先在右上角输入正确口令并点【确认解锁】");
    }
    await loadAll();
  }

  async function handleDeleteSubmission(id: string) {
    await fetch(`/api/submissions?id=${id}`, {
      method: "DELETE",
      headers: { "x-admin-token": adminToken },
    });
    await loadAll();
  }

  // ========== 5.5 API 中转站保存、编辑与真实探活 ==========
  async function handleSaveRelay(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const method = editingRelayId ? "PUT" : "POST";
      const res = await fetch("/api/relays", {
        method,
        headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
        body: JSON.stringify({
          id: editingRelayId || undefined,
          name: rlName,
          baseUrl: rlBaseUrl,
          probeUrl: rlProbeUrl || `${rlBaseUrl.replace(/\/$/, "")}/api/status`,
          rechargeRateCny: parseFloat(rlRate) || 2.0,
          claudeRatio: parseFloat(rlClaudeRatio) || 1.0,
          gptRatio: parseFloat(rlGptRatio) || 1.0,
          geminiRatio: parseFloat(rlGeminiRatio) || 1.0,
          modelsSupported: rlModels,
          channelSource: rlSource,
          freeCreditNote: rlFreeNote,
          affInviteParam: rlAff,
          contact: rlContact,
          isFeatured: rlFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "保存中转站失败");
      setEditingRelayId(null);
      setRlName("");
      setRlBaseUrl("");
      setRlProbeUrl("");
      setMsg("✅ API 中转站已保存并完成实时探活测速！");
      await loadAll();
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : "保存失败"}`);
    } finally {
      setBusy(false);
    }
  }

  function startEditRelay(r: ApiRelayRow) {
    setEditingRelayId(r.id);
    setRlName(r.name);
    setRlBaseUrl(r.baseUrl);
    setRlProbeUrl(r.probeUrl);
    setRlRate(String(r.rechargeRateCny));
    setRlClaudeRatio(String(r.claudeRatio));
    setRlGptRatio(String(r.gptRatio));
    setRlGeminiRatio(String(r.geminiRatio));
    setRlModels(r.modelsSupported);
    setRlSource(r.channelSource);
    setRlFreeNote(r.freeCreditNote || "");
    setRlAff(r.affInviteParam || "");
    setRlContact(r.contact || "");
    setRlFeatured(r.isFeatured);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleProbeSingleRelay(relayId: string) {
    setBusy(true);
    setMsg("正在对该 API 中转站发送真实 HTTP 心跳探针并检测模型定价...");
    try {
      const res = await fetch("/api/collect", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
        body: JSON.stringify({ mode: "relay_single", relayId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "探活失败");
      setMsg(`✅ 探活完成：状态 ${data.relay.onlineStatus}，真实延迟 ${data.relay.latencyMs}ms！`);
      await loadAll();
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : "探活失败"}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleProbeAllRelays() {
    setBusy(true);
    setMsg("正在批量对全部已收录 API 中转站进行心跳测速...");
    try {
      const res = await fetch("/api/collect", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
        body: JSON.stringify({ mode: "relays" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "批量探活失败");
      setMsg(`✅ 全部 API 中转站探活完成：共检测 ${data.totalProbed} 家，在线 ${data.onlineCount} 家！`);
      await loadAll();
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : "探活失败"}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteRelay(id: string) {
    await fetch(`/api/relays?id=${id}`, {
      method: "DELETE",
      headers: { "x-admin-token": adminToken },
    });
    await loadAll();
  }

  async function handleSeoPush() {
    setBusy(true);
    setMsg("正在向 Bing / IndexNow / ChatGPT 搜索联盟主动推送全站最新 URL...");
    try {
      const res = await fetch("/api/seo-push", {
        method: "POST",
        headers: { "x-admin-token": adminToken },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "推送失败");
      if (data.briefing) setDailyBriefing(data.briefing);
      setMsg(`🚀 ${data.detail}`);
      await loadAll();
    } catch (err) {
      setMsg(`❌ ${err instanceof Error ? err.message : "推送失败"}`);
    } finally {
      setBusy(false);
    }
  }

  const pendingSubs = submissions.filter((s) => s.status === "pending");

  if (authChecking) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center text-sm text-slate-500">
        正在校验站长安全会话...
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:py-20">
        <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-8 shadow-xl space-y-5">
          <div className="space-y-1.5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-sm">
              <KeyRound className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-950">查AI价 Pro · 站长运营控制台</h1>
            <p className="text-xs text-slate-500">
              验证通过后自动签发 7 天加密 HttpOnly 会话，电脑/手机端均无需反复贴口令。
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-3 text-xs">
            <input
              type="password"
              autoFocus
              placeholder="请输入站长管理口令..."
              value={adminToken}
              onChange={(e) => setAdminToken(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
            {authError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700">
                {authError}
              </div>
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-950 py-3 text-sm font-bold text-white hover:bg-blue-700 transition shadow-2xs"
            >
              安全登录运营后台（7天免重输） →
            </button>
          </form>
        </div>
      </div>
    );
  }

  const failedSourcesCount = sources.filter((x) => x.enabled && x.lastStatus === "error").length;
  const zeroOfferCount = sources.filter((x) => x.enabled && x._count.offers === 0).length;

  const SIDEBAR_ITEMS: Array<{
    key: typeof activeTab;
    label: string;
    badge?: string;
    highlight?: boolean;
    icon: React.ReactNode;
  }> = [
    { key: "overview", label: "经营转化总览", icon: <BarChart3 className="h-4 w-4" /> },
    {
      key: "submissions",
      label: "收录展位 & 审核",
      badge: pendingSubs.length > 0 ? `${pendingSubs.length} 待审` : `${submissions.length}`,
      highlight: pendingSubs.length > 0,
      icon: <Award className="h-4 w-4" />,
    },
    { key: "articles", label: "AI 资讯文章", icon: <FileText className="h-4 w-4" /> },
    {
      key: "scrapers",
      label: "店铺健康 & 采集",
      badge: failedSourcesCount > 0 ? `${failedSourcesCount} 报错` : `${sources.length}`,
      icon: <RefreshCw className="h-4 w-4" />,
    },
    { key: "relays", label: "API 中转测速", badge: `${relays.length}`, icon: <Cpu className="h-4 w-4" /> },
    { key: "skus", label: "20 大标准 SKU", badge: `${products.length}`, icon: <Layers className="h-4 w-4" /> },
    { key: "paofu", label: "跑付收量看板", badge: `${paofuBoards.length}`, icon: <Coins className="h-4 w-4" /> },
    { key: "rss", label: "RSS 资讯源", badge: `${rssFeeds.length}`, icon: <Rss className="h-4 w-4" /> },
    { key: "contacts", label: "站点设置 & 密钥", icon: <MessageSquare className="h-4 w-4" /> },
    { key: "seo", label: "SEO 收录推送", icon: <Rocket className="h-4 w-4" /> },
  ];

  const selectTab = (k: typeof activeTab) => {
    setActiveTab(k);
    setMobileNavOpen(false);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-[1380px] px-3 sm:px-5 py-5 sm:py-6">
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* Desktop Left Fixed Sidebar */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col rounded-3xl border border-slate-200 bg-white p-3.5 shadow-2xs sticky top-[82px] space-y-3">
          <div className="px-2.5 pt-1 pb-2 border-b border-slate-100">
            <div className="text-sm font-extrabold text-slate-950">查AI价 Pro 控制台</div>
            <div className="mt-0.5 text-[11px] text-emerald-600 font-semibold">
              ● {autoCollectEnabled ? `每 ${autoCollectMinutes} 分钟自动巡检` : "自动巡检已暂停"}
            </div>
          </div>

          <nav className="space-y-1 text-xs font-bold">
            {SIDEBAR_ITEMS.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectTab(item.key)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 transition ${
                    active
                      ? "bg-slate-950 text-white shadow-xs"
                      : item.highlight
                        ? "bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] tnum ${
                        active
                          ? "bg-white/20 text-white"
                          : item.highlight
                            ? "bg-amber-500 text-white"
                            : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition"
            >
              <LogOut className="h-3.5 w-3.5" /> 退出安全登录
            </button>
          </div>
        </aside>

        {/* Mobile Top Control Bar + Slide-over Drawer */}
        <div className="lg:hidden w-full flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-900"
          >
            <Menu className="h-4 w-4 text-blue-600" />
            {SIDEBAR_ITEMS.find((x) => x.key === activeTab)?.label || "运营控制台"}
            {pendingSubs.length > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] text-white">
                {pendingSubs.length} 待审
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600"
          >
            退出
          </button>
        </div>

        {mobileNavOpen && (
          <div
            className="lg:hidden fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              className="w-72 max-w-[85vw] h-full bg-white p-4 shadow-2xl flex flex-col justify-between overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <strong className="text-sm text-slate-950">查AI价 Pro 控制台</strong>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <nav className="space-y-1 text-xs font-bold">
                  {SIDEBAR_ITEMS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => selectTab(item.key)}
                      className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 ${
                        activeTab === item.key ? "bg-slate-950 text-white" : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        {item.icon}
                        {item.label}
                      </span>
                      {item.badge && <span className="text-[10px] opacity-80">{item.badge}</span>}
                    </button>
                  ))}
                </nav>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-4 w-full rounded-xl border border-slate-200 py-2 text-xs font-bold text-rose-600"
              >
                退出安全登录
              </button>
            </div>
          </div>
        )}

        {/* Main Workspace Content */}
        <div className="flex-1 min-w-0 w-full space-y-5">
          {msg && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
              <span>{msg}</span>
              <button type="button" onClick={() => setMsg("")} className="text-emerald-600 hover:text-emerald-900">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* NEW TAB: Business Overview Dashboard */}
          {activeTab === "overview" && (
            <AdminOverviewPanel adminToken={adminToken} onNavigate={selectTab} />
          )}

          {/* UPGRADED TAB: Official Showcase & Submissions Manager */}
          {activeTab === "submissions" && (
            <AdminShowcasePanel
              adminToken={adminToken}
              submissions={submissions}
              onReload={() => loadAll(adminToken, true)}
              onFlash={setMsg}
            />
          )}

          {/* NEW TAB: AI Guides & SEO Articles CMS */}
          {activeTab === "articles" && (
            <AdminArticlesPanel
              adminToken={adminToken}
              products={products.map((p) => ({ id: p.id, slug: p.slug, name: p.name }))}
              onFlash={setMsg}
            />
          )}

      {/* ==================== TAB 1: 发卡网抓取源可视化配置 ==================== */}
      {activeTab === "scrapers" && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
            <div className="flex flex-wrap items-center gap-3">
              <strong className="text-slate-900">🧹 店铺健康一键巡检</strong>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-bold text-emerald-700 tnum">
                启用中 {sources.filter((x) => x.enabled).length} 家
              </span>
              <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 font-bold text-rose-700 tnum">
                采集报错 {failedSourcesCount} 家
              </span>
              <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 font-bold text-amber-800 tnum">
                0 报价死店 {zeroOfferCount} 家
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-bold">
              {failedSourcesCount > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleBulkSourceAction("recollect_failed")}
                  className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-blue-700 hover:bg-blue-100"
                >
                  重采报错店 ({failedSourcesCount})
                </button>
              )}
              {zeroOfferCount > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleBulkSourceAction("disable_zero_offers")}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-rose-700 hover:bg-rose-100"
                >
                  一键停用 0 报价死店 ({zeroOfferCount})
                </button>
              )}
            </div>
          </section>
          <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Play className="h-4 w-4 text-blue-600" />
                  {editingSourceId
                    ? "编辑现有发卡网抓取规则"
                    : "新增发卡网抓取源（支持自动识别 & 自定义 CSS 标签选择器）"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  以后遇到任何新卡网，贴入网址点「① 试抓取预览」，能看到商品后点「② 保存抓取源」即可全自动定时更新！
                </p>
              </div>
              <div className="flex gap-2">
                {editingSourceId && (
                  <button
                    type="button"
                    onClick={() => setEditingSourceId(null)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    取消编辑
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCollectAll}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
                  一键抓取全部已启用卡网
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">渠道店铺名称</label>
                <input
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">
                  目标抓取网址 / 商品接口 URL
                </label>
                <input
                  value={testUrl}
                  onChange={(e) => setTestUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">抓取解析模式</label>
                <select
                  value={adapterType}
                  onChange={(e) => setAdapterType(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                >
                  <option value="auto">✨ 智能自动识别 (推荐)</option>
                  <option value="dujiaoka">独角数卡 HTML 模板</option>
                  <option value="acgfaka">异次元发卡 API 模板</option>
                  <option value="json_api">链动 / 通用 JSON 接口</option>
                  <option value="custom_rule">🛠️ 自定义 CSS 标签规则</option>
                  <option value="firecrawl">🔥 Firecrawl 动态渲染</option>
                </select>
              </div>
            </div>

            {/* 当选择自定义 CSS 标签规则时展开可视化选择器输入框 */}
            {adapterType === "custom_rule" && (
              <div className="grid gap-3 sm:grid-cols-4 rounded-2xl border border-blue-200 bg-blue-50/50 p-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    商品列表项选择器 (item)
                  </label>
                  <input
                    value={itemSelector}
                    onChange={(e) => setItemSelector(e.target.value)}
                    placeholder=".goods-card 或 tr"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    标题选择器 (title)
                  </label>
                  <input
                    value={titleSelector}
                    onChange={(e) => setTitleSelector(e.target.value)}
                    placeholder=".goods-title 或 a"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    价格选择器 (price)
                  </label>
                  <input
                    value={priceSelector}
                    onChange={(e) => setPriceSelector(e.target.value)}
                    placeholder=".price"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    库存选择器 (stock)
                  </label>
                  <input
                    value={stockSelector}
                    onChange={(e) => setStockSelector(e.target.value)}
                    placeholder=".stock"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-4 items-end text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  该店铺客服联系方式（选填）
                </label>
                <input
                  value={merchantContact}
                  onChange={(e) => setMerchantContact(e.target.value)}
                  placeholder="如 TG: @shop_kf / QQ: 12345"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  AFF 推广返佣参数（选填）
                </label>
                <input
                  value={affParam}
                  onChange={(e) => setAffParam(e.target.value)}
                  placeholder="如 aff=airadar"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleDryRun}
                className="rounded-xl border border-blue-600 bg-blue-50 py-2 font-bold text-blue-700 hover:bg-blue-100 transition"
              >
                ① 先试抓取预览结果
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveSource}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-blue-600 py-2 font-bold text-white hover:bg-blue-700 transition"
              >
                <Save className="h-3.5 w-3.5" />
                {editingSourceId ? "② 保存修改并立即重抓" : "② 保存新抓取源并入库"}
              </button>
            </div>

            {dryRunItems && (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-100 font-semibold text-slate-600">
                    <tr>
                      <th className="px-3 py-2">抓取到的原始商品名</th>
                      <th className="px-3 py-2">价格</th>
                      <th className="px-3 py-2">库存</th>
                      <th className="px-3 py-2">自动归入标准品</th>
                      <th className="px-3 py-2">防钓鱼判定</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 bg-white">
                    {dryRunItems.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 text-slate-800 font-medium">{item.rawTitle}</td>
                        <td className="px-3 py-2 font-bold text-emerald-600">
                          ¥{item.priceCny.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-slate-600">
                          {item.inStock
                            ? item.stockCount !== null
                              ? `现货 ${item.stockCount}`
                              : "有货"
                            : "缺货(0)"}
                        </td>
                        <td className="px-3 py-2">
                          {item.matchedSlug ? (
                            <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-semibold text-emerald-700">
                              {item.matchedSlug}
                            </span>
                          ) : (
                            <span className="text-slate-400">未命中词典</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {item.isBait ? (
                            <span className="text-amber-700 font-medium">
                              ⚠️ 自动折叠 ({item.baitReason})
                            </span>
                          ) : (
                            <span className="text-emerald-600 font-semibold">✓ 有效报价</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 找店搜索口令提示 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Search className="h-4 w-4 text-blue-600" />
              找源头店技巧：去 Google 搜右侧口令即可挖出真实卡网网址贴进来 ➔
            </span>
            <div className="flex flex-wrap gap-2">
              <code className="rounded bg-slate-100 px-2.5 py-1 text-blue-700">
                site:ldxp.cn &quot;Gemini Pro&quot;
              </code>
              <code className="rounded bg-slate-100 px-2.5 py-1 text-blue-700">
                inurl:/buy/ &quot;Claude&quot; &quot;库存&quot;
              </code>
            </div>
          </div>

          {/* 已配置发卡网列表（按 16688 / 链动寄售担保 / 个人独立自建网站 分组筛选 & 搜索） */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                已配置的发卡网抓取源列表（已按大平台担保店与个人独立站自动分组）
              </h3>
              <input
                value={sourceSearch}
                onChange={(e) => setSourceSearch(e.target.value)}
                placeholder="搜店铺名或网址..."
                className="w-52 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
              />
            </div>

            <div className="flex flex-wrap gap-2 text-xs font-bold">
              {[
                { key: "ALL" as const, label: `全部店铺 (${sources.length})` },
                {
                  key: "escrow_16688" as const,
                  label: `🛡️ 16688商城 (${sources.filter((s) => classifyShopPlatform(s).group === "escrow_16688").length})`,
                },
                {
                  key: "escrow_liandong" as const,
                  label: `🛡️ 链动/寄售担保 (${sources.filter((s) => classifyShopPlatform(s).group === "escrow_liandong").length})`,
                },
                {
                  key: "standalone" as const,
                  label: `⚠️ 个人独立自建站 (${sources.filter((s) => classifyShopPlatform(s).group === "standalone").length})`,
                },
              ].map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setSourceGroupFilter(g.key)}
                  className={`rounded-xl px-3.5 py-2 transition ${
                    sourceGroupFilter === g.key
                      ? g.key === "standalone"
                        ? "bg-amber-600 text-white"
                        : "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">归属平台</th>
                    <th className="px-4 py-3">店铺名称 & 客服</th>
                    <th className="px-4 py-3">抓取 URL</th>
                    <th className="px-4 py-3">商品数</th>
                    <th className="px-4 py-3">启用状态</th>
                    <th className="px-4 py-3 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sources
                    .filter((s) => {
                      const meta = classifyShopPlatform(s);
                      if (sourceGroupFilter !== "ALL" && meta.group !== sourceGroupFilter) {
                        return false;
                      }
                      const q = sourceSearch.trim().toLowerCase();
                      if (
                        q &&
                        !s.name.toLowerCase().includes(q) &&
                        !s.scrapeUrl.toLowerCase().includes(q)
                      ) {
                        return false;
                      }
                      return true;
                    })
                    .map((s) => {
                      const meta = classifyShopPlatform(s);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                meta.group === "escrow_16688"
                                  ? "bg-emerald-50 border border-emerald-200 text-emerald-700"
                                  : meta.group === "escrow_liandong"
                                    ? "bg-blue-50 border border-blue-200 text-blue-700"
                                    : "bg-amber-50 border border-amber-300 text-amber-800"
                              }`}
                            >
                              {meta.badge}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{s.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {s.merchantContact || "未填客服"} · {s.affParam || "无AFF"}
                            </div>
                          </td>
                          <td className="px-4 py-3 max-w-xs truncate text-slate-500">
                            {s.scrapeUrl}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-700">
                            {s._count.offers} 条
                          </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleSource(s)}
                          className={`rounded-full px-2.5 py-0.5 font-semibold ${
                            s.enabled
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {s.enabled ? "● 已启用" : "已停用"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => handleCollectSingle(s.id)}
                          className="font-semibold text-emerald-600 hover:underline"
                        >
                          立即抓一次
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditSource(s)}
                          className="inline-flex items-center gap-0.5 font-semibold text-blue-600 hover:underline"
                        >
                          <Edit3 className="h-3 w-3" /> 编辑配置
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSource(s.id)}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          删除
                        </button>
                      </td>
                    </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </section>

          {/* 采集运行日志 */}
          <section className="space-y-2">
            <h3 className="text-sm font-extrabold text-slate-900">
              最近抓取运行日志 ({logs.length})
            </h3>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2">时间</th>
                    <th className="px-3 py-2">目标</th>
                    <th className="px-3 py-2">引擎</th>
                    <th className="px-3 py-2">详情</th>
                    <th className="px-3 py-2">耗时</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.slice(0, 12).map((l) => (
                    <tr key={l.id}>
                      <td className="px-3 py-2 text-slate-400 whitespace-nowrap">
                        {new Date(l.createdAt).toLocaleTimeString()}
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-800 whitespace-nowrap">
                        {l.targetName}
                      </td>
                      <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                        {l.adapterUsed}
                      </td>
                      <td
                        className={`px-3 py-2 ${
                          l.status === "ok" ? "text-slate-700" : "text-rose-600"
                        }`}
                      >
                        {l.message}
                      </td>
                      <td className="px-3 py-2 text-slate-400 whitespace-nowrap">
                        {l.durationMs}ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 1.5: API 中转站监测与倍率配置 ==================== */}
      {activeTab === "relays" && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveRelay}
            className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 text-xs shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {editingRelayId
                    ? "编辑 API 中转站参数与联系方式"
                    : "新增 API 中转站（支持把你自己的中转站勾选「严选推荐置顶」导流）"}
                </h2>
                <p className="text-slate-500 mt-0.5">
                  保存后系统每 20 分钟自动请求其探活地址测量真实延迟与在线率，并自动拼接你的 AFF 邀请注册参数。
                </p>
              </div>
              <div className="flex gap-2">
                {editingRelayId && (
                  <button
                    type="button"
                    onClick={() => setEditingRelayId(null)}
                    className="rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-600"
                  >
                    取消编辑
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleProbeAllRelays}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700 transition"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
                  一键真实探活全部中转站
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">中转站名称 *</label>
                <input
                  required
                  value={rlName}
                  onChange={(e) => setRlName(e.target.value)}
                  placeholder="例如：极光官转 API"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  站点主页 / 注册链接 *
                </label>
                <input
                  required
                  type="url"
                  value={rlBaseUrl}
                  onChange={(e) => setRlBaseUrl(e.target.value)}
                  placeholder="https://your-relay.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  心跳探活地址（留空默认探测 /api/status）
                </label>
                <input
                  value={rlProbeUrl}
                  onChange={(e) => setRlProbeUrl(e.target.value)}
                  placeholder="https://your-relay.com/api/status"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  充值系数 (¥人民币 / 1刀额度)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={rlRate}
                  onChange={(e) => setRlRate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Claude 模型倍率
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={rlClaudeRatio}
                  onChange={(e) => setRlClaudeRatio(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  GPT / Codex 倍率
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={rlGptRatio}
                  onChange={(e) => setRlGptRatio(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Gemini 模型倍率
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={rlGeminiRatio}
                  onChange={(e) => setRlGeminiRatio(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  支持模型家族 (逗号分隔)
                </label>
                <input
                  value={rlModels}
                  onChange={(e) => setRlModels(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  线路上游说明
                </label>
                <input
                  value={rlSource}
                  onChange={(e) => setRlSource(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  注册福利标签（选填）
                </label>
                <input
                  value={rlFreeNote}
                  onChange={(e) => setRlFreeNote(e.target.value)}
                  placeholder="注册送 $0.5 测速金"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  售后客服 / 群（选填）
                </label>
                <input
                  value={rlContact}
                  onChange={(e) => setRlContact(e.target.value)}
                  placeholder="TG: @xxx / QQ群: xxx"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-700">AFF 邀请参数：</span>
                  <input
                    value={rlAff}
                    onChange={(e) => setRlAff(e.target.value)}
                    placeholder="如 aff=abcd"
                    className="w-36 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-blue-700">
                  <input
                    type="checkbox"
                    checked={rlFeatured}
                    onChange={(e) => setRlFeatured(e.target.checked)}
                    className="accent-blue-600"
                  />
                  设为「严选推荐」置顶展示
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 font-bold text-white hover:bg-blue-700 transition"
              >
                <Save className="h-4 w-4" />
                {editingRelayId ? "保存中转站修改" : "添加中转站并探活"}
              </button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">中转站名称 & 客服</th>
                  <th className="px-4 py-3">充值汇率 × Claude倍率</th>
                  <th className="px-4 py-3">实际折算价</th>
                  <th className="px-4 py-3">探活状态</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {relays.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">
                        {r.name}{" "}
                        {r.isFeatured && (
                          <span className="ml-1 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] text-white">
                            置顶
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {r.baseUrl} · {r.contact || "未填客服"}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      ¥{r.rechargeRateCny}/刀 × {r.claudeRatio}x
                    </td>
                    <td className="px-4 py-3 font-extrabold text-emerald-600">
                      ¥{(r.rechargeRateCny * r.claudeRatio).toFixed(2)} / 等价$1
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          r.onlineStatus === "online"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {r.onlineStatus} · {r.latencyMs}ms ({r.uptimePct}%)
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => handleProbeSingleRelay(r.id)}
                        className="font-semibold text-emerald-600 hover:underline"
                      >
                        立即测速
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditRelay(r)}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRelay(r.id)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: 全站联系方式修改 & 插件密钥 ==================== */}
      {activeTab === "contacts" && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 text-xs shadow-2xs"
        >
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              全站联系方式修改（保存后顶部弹窗、右下角悬浮客服、跑付页横幅与页脚立即同步）
            </h2>
            <p className="text-slate-500 mt-0.5">
              无需修改任何代码或重启服务器，填好你自己的微信号、二维码、TG 或 QQ 群点保存即可。
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">网站名称</label>
              <input
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                站长客服微信号
              </label>
              <input
                value={wechatId}
                onChange={(e) => setWechatId(e.target.value)}
                placeholder="你的微信号"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                微信二维码图片 URL（选填）
              </label>
              <input
                value={wechatQrUrl}
                onChange={(e) => setWechatQrUrl(e.target.value)}
                placeholder="https://.../qr.png（填入后客服弹窗直接展示二维码）"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                站长 Telegram 个人号
              </label>
              <input
                value={telegramUser}
                onChange={(e) => setTelegramUser(e.target.value)}
                placeholder="@your_tg"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Telegram 交流群链接
              </label>
              <input
                value={telegramGroup}
                onChange={(e) => setTelegramGroup(e.target.value)}
                placeholder="https://t.me/your_group"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">QQ 交流群号</label>
              <input
                value={qqGroup}
                onChange={(e) => setQqGroup(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">商务合作邮箱</label>
              <input
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                客服弹窗顶部引导说明（在线时间 / 合作范围）
              </label>
              <input
                value={contactNote}
                onChange={(e) => setContactNote(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              全站顶部公告条文字（留空则自动隐藏公告条）
            </label>
            <input
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
            />
          </div>

          {/* 定时自动抓取开关 & Firecrawl / LLM 在线密钥配置 */}
          <div className="border-t border-slate-200 pt-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">
              后台自动定时巡检 & 可选增强抓取密钥（Firecrawl / 大模型自动归类）
            </h3>

            <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-emerald-700">
                <input
                  type="checkbox"
                  checked={autoCollectEnabled}
                  onChange={(e) => setAutoCollectEnabled(e.target.checked)}
                  className="accent-emerald-600"
                />
                开启后台自动定时抓取
              </label>
              <div className="flex items-center gap-2">
                <span className="text-slate-600">自动巡检间隔（分钟）：</span>
                <input
                  type="number"
                  min={5}
                  max={1440}
                  value={autoCollectMinutes}
                  onChange={(e) => setAutoCollectMinutes(Number(e.target.value) || 20)}
                  className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-slate-900"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  [可选] Firecrawl API Key（抓复杂动态网页用）
                </label>
                <input
                  type="password"
                  value={firecrawlApiKey}
                  onChange={(e) => setFirecrawlApiKey(e.target.value)}
                  placeholder="fc-..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Firecrawl 接口地址（官方或自建 Docker 地址）
                </label>
                <input
                  value={firecrawlBaseUrl}
                  onChange={(e) => setFirecrawlBaseUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  [可选] 大模型 API Key（陌生商品名智能归类用，如 DeepSeek）
                </label>
                <input
                  type="password"
                  value={llmApiKey}
                  onChange={(e) => setLlmApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">大模型 Base URL</label>
                  <input
                    value={llmApiBaseUrl}
                    onChange={(e) => setLlmApiBaseUrl(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">模型名</label>
                  <input
                    value={llmModel}
                    onChange={(e) => setLlmModel(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 transition shadow-xs"
          >
            <Save className="h-4 w-4" /> 保存所有联系方式与系统配置
          </button>
        </form>
      )}

      {/* ==================== TAB 3: AI 资讯 RSS 抓取源管理 ==================== */}
      {activeTab === "rss" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddRssFeed}
            className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 text-xs shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  AI 综合资讯 RSS 订阅源配置
                </h2>
                <p className="text-slate-500 mt-0.5">
                  自由添加任何国内外 AI 媒体、官方博客或开源社区的 RSS/Atom 地址，一键抓取文章并自动挂载比价卡片。
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleRunRssCollect}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 font-bold text-white hover:bg-emerald-700 transition"
              >
                <Rss className="h-3.5 w-3.5" />
                {busy ? "正在连接抓取..." : "立即抓取全部启用 RSS 源"}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-4 items-end">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">资讯源名称 *</label>
                <input
                  required
                  value={newRssName}
                  onChange={(e) => setNewRssName(e.target.value)}
                  placeholder="例如：机器之心 / Anthropic Blog"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">RSS / XML 地址 *</label>
                <input
                  required
                  type="url"
                  value={newRssUrl}
                  onChange={(e) => setNewRssUrl(e.target.value)}
                  placeholder="https://example.com/feed.xml"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-blue-600 py-2 font-bold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" /> 添加 RSS 源
              </button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">资讯源名称</th>
                  <th className="px-4 py-3">RSS 地址</th>
                  <th className="px-4 py-3">分类标签</th>
                  <th className="px-4 py-3">状态</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rssFeeds.map((f) => (
                  <tr key={f.id}>
                    <td className="px-4 py-3 font-bold text-slate-900">{f.name}</td>
                    <td className="px-4 py-3 max-w-sm truncate text-slate-500">{f.url}</td>
                    <td className="px-4 py-3 text-blue-600 font-medium">{f.category}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleRss(f)}
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          f.enabled
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {f.enabled ? "● 启用中" : "已停用"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteRss(f.id)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: 标准商品 SKU 与归类匹配词管理 ==================== */}
      {activeTab === "skus" && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveSku}
            className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 text-xs shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {editingProductId ? "编辑标准商品 SKU 与归类关键词" : "新增标准比价商品 SKU"}
                </h2>
                <p className="text-slate-500 mt-0.5">
                  爬虫抓回来的商品名只要包含下方「归类匹配词」（用逗号分隔即可），就会自动归入该单品比价页！
                </p>
              </div>
              {editingProductId && (
                <button
                  type="button"
                  onClick={() => setEditingProductId(null)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-600"
                >
                  取消编辑
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  URL 别名 (slug) *
                </label>
                <input
                  required
                  disabled={Boolean(editingProductId)}
                  value={skuSlug}
                  onChange={(e) => setSkuSlug(e.target.value)}
                  placeholder="如 gpt-5-pro-month"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">商品展示标题 *</label>
                <input
                  required
                  value={skuName}
                  onChange={(e) => setSkuName(e.target.value)}
                  placeholder="如 GPT-5 Pro 独享与代充对比"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">品牌分组 *</label>
                <input
                  required
                  value={skuBrand}
                  onChange={(e) => setSkuBrand(e.target.value)}
                  placeholder="Gemini / Claude / ChatGPT"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  官方正价基准 (¥)
                </label>
                <input
                  type="number"
                  value={skuOfficialPrice}
                  onChange={(e) => setSkuOfficialPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  自动归类包含关键词（多个词用逗号分隔）*
                </label>
                <input
                  required
                  value={skuKeywords}
                  onChange={(e) => setSkuKeywords(e.target.value)}
                  placeholder="例如：gemini ultra, google ultra, 20x"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  排除关键词（含这些词时不归入此商品，逗号分隔）
                </label>
                <input
                  value={skuExclude}
                  onChange={(e) => setSkuExclude(e.target.value)}
                  placeholder="例如：试用, 普号"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                买前避坑与页面摘要说明（同时用于 SEO 描述）
              </label>
              <input
                value={skuSummary}
                onChange={(e) => setSkuSummary(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 font-bold text-white hover:bg-blue-700"
            >
              <Save className="h-4 w-4" />
              {editingProductId ? "保存 SKU 修改" : "新增标准品页面"}
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">品牌</th>
                  <th className="px-4 py-3">标准商品名称 & URL</th>
                  <th className="px-4 py-3">当前归类匹配关键词</th>
                  <th className="px-4 py-3">已匹配报价</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-bold text-slate-800">{p.brand}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{p.name}</div>
                      <div className="text-[11px] text-slate-400">/products/{p.slug}</div>
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate text-slate-600">{p.keywords}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-600">
                      {p._count.offers} 条
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => startEditProduct(p)}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        编辑关键词与说明
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 5: 跑付号台管理 & 入驻待审 ==================== */}
      {activeTab === "paofu" && (
        <div className="space-y-6">
          {pendingSubs.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-extrabold text-slate-900">
                前台提交待审核队列 ({pendingSubs.length})
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {pendingSubs.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-sm">{sub.shopName}</span>
                      <span className="rounded bg-white border border-amber-200 px-2 py-0.5 font-semibold text-amber-700">
                        {sub.subType === "paofu" ? "跑付号台" : sub.templateType}
                      </span>
                    </div>
                    {sub.shopUrl && <div className="text-blue-600 break-all">{sub.shopUrl}</div>}
                    <div className="font-semibold text-slate-700">联系方式：{sub.contact}</div>
                    {sub.note && <div className="text-slate-600">说明：{sub.note}</div>}
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleReviewSubmission(sub.id, "approve")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" /> 批准上线
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewSubmission(sub.id, "reject")}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-slate-600 hover:text-rose-600"
                      >
                        <X className="h-3.5 w-3.5" /> 驳回
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <form
            onSubmit={handleSavePaofu}
            className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 text-xs shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                {editingPaofuId ? "编辑跑付号台报价与联系方式" : "新增跑付收量号台"}
              </h2>
              {editingPaofuId && (
                <button
                  type="button"
                  onClick={() => setEditingPaofuId(null)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-slate-600"
                >
                  取消编辑
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">平台</label>
                <select
                  value={pfPlatform}
                  onChange={(e) => setPfPlatform(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                >
                  <option value="Claude">Claude</option>
                  <option value="Gemini">Gemini</option>
                  <option value="豆包">豆包</option>
                  <option value="OpenAI">OpenAI</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">号台名称 *</label>
                <input
                  required
                  value={pfName}
                  onChange={(e) => setPfName(e.target.value)}
                  placeholder="如 Claude-极速台"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">醒目报价文案 *</label>
                <input
                  required
                  value={pfPriceSummary}
                  onChange={(e) => setPfPriceSummary(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  对接客服联系方式 *
                </label>
                <input
                  required
                  value={pfContact}
                  onChange={(e) => setPfContact(e.target.value)}
                  placeholder="TG / 微信 / QQ"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">排序基准价(¥/刀)</label>
                <input
                  type="number"
                  step="0.1"
                  value={pfUnitPrice}
                  onChange={(e) => setPfUnitPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">结算周期</label>
                <input
                  value={pfSettlement}
                  onChange={(e) => setPfSettlement(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">适配套餐</label>
                <input
                  value={pfPlans}
                  onChange={(e) => setPfPlans(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  专属注册/邀请返佣链接（选填，填后前台显示「立即注册托管出租」按钮）
                </label>
                <input
                  value={pfTargetUrl}
                  onChange={(e) => setPfTargetUrl(e.target.value)}
                  placeholder="如 https://jeecash.ai/signup?code=..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">详细上号说明</label>
                <input
                  value={pfRequirement}
                  onChange={(e) => setPfRequirement(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 font-bold text-white hover:bg-blue-700"
            >
              <Save className="h-4 w-4" />
              {editingPaofuId ? "保存号台修改" : "发布新跑付号台"}
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">平台</th>
                  <th className="px-4 py-3">号台名称</th>
                  <th className="px-4 py-3">当前报价</th>
                  <th className="px-4 py-3">对接联系方式</th>
                  <th className="px-4 py-3">状态</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paofuBoards.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 font-semibold text-slate-700">{b.platform}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">{b.name}</td>
                    <td className="px-4 py-3 font-bold text-emerald-600">{b.priceSummary}</td>
                    <td className="px-4 py-3 text-blue-600 font-medium">{b.contact}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleTogglePaofuStatus(b.id, b.status)}
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          b.status === "收量中"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {b.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => startEditPaofu(b)}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePaofu(b.id)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* ==================== TAB 7: SEO 搜索排名一键推送与外链工具台 ==================== */}
      {activeTab === "seo" && (
        <div className="space-y-6 text-xs">
          <section className="rounded-3xl border border-emerald-200 bg-white p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  🤖 24/7 全自动无人值守内容运营 & IndexNow 搜索引擎秒推
                </h2>
                <p className="text-slate-500 mt-0.5">
                  服务器后台已开启每 20 分钟自动抓价探活 + 每 6 小时自动抓取中文AI资讯、自动撰写《今日全网AI底价日报》并自动推送到 Bing/ChatGPT 搜索收录！你也可以随时点右侧按钮立即执行一轮：
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleSeoPush}
                className="rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white hover:bg-emerald-700 transition shadow-xs"
              >
                {busy ? "正在执行自动运营..." : "🚀 立即生成今日日报并推送到搜索引擎"}
              </button>
            </div>

            {dailyBriefing && (
              <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">
                    📣 今日实时底价群发播报（自动提取今日真实最低价，一键复制发你的企业微信群 / TG群）：
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(dailyBriefing);
                      setMsg("✅ 已复制今日行情速报！直接粘贴到你的企业微信群或 TG 群即可。");
                    }}
                    className="rounded-lg bg-blue-600 px-3 py-1 font-bold text-white hover:bg-blue-700"
                  >
                    一键复制今日群报
                  </button>
                </div>
                <pre className="whitespace-pre-wrap text-xs text-slate-700 font-sans leading-relaxed">
                  {dailyBriefing}
                </pre>
              </div>
            )}
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5">
              <h3 className="text-sm font-extrabold text-slate-900">
                第 1 步：绑定 Google Search Console（只做一次）
              </h3>
              <p className="text-slate-600 leading-relaxed">
                1. 打开 <b>https://search.google.com/search-console</b>，选择「网域」输入{" "}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded text-blue-700">
                  chaaijia.com
                </code>
                （支持一键调用 Cloudflare 自动验证所有权！）。
              </p>
              <p className="text-slate-600 leading-relaxed">
                2. 验证通过后点左侧「站点地图 (Sitemaps)」，粘贴下方地址提交：
              </p>
              <code className="block rounded-xl bg-slate-100 border border-slate-200 p-2.5 font-semibold text-blue-700 select-all">
                https://chaaijia.com/sitemap.xml
              </code>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5">
              <h3 className="text-sm font-extrabold text-slate-900">
                第 2 步：绑定 Bing 必应站长平台（国内免翻墙程序员流量大头）
              </h3>
              <p className="text-slate-600 leading-relaxed">
                1. 打开 <b>https://www.bing.com/webmasters</b>，如果你先绑了上面的 Google，可以直接点「从 Google Search Console 一键导入」，10 秒完成验证！
              </p>
              <p className="text-slate-600 leading-relaxed">
                2. 同样在 Sitemaps 里提交{" "}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded text-blue-700">
                  https://chaaijia.com/sitemap.xml
                </code>
                。
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 space-y-2.5">
            <h3 className="text-sm font-extrabold text-slate-900">
              第 3 步：冷启动破零 & 拿高权自然外链（直接复制去 Linux.do / V2EX / NodeSeek 发帖）
            </h3>
            <p className="text-slate-600">
              新域名刚注册前两周最缺高权重技术社区外链，去这几个论坛「分享创造 / 推广」节点发下面这段纯工具分享帖，当天就能引来第一批真实流量并加速 Google 出沙盒：
            </p>
            <textarea
              readOnly
              rows={5}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-700 leading-relaxed"
              defaultValue={`标题：【开源思路分享】受够了卡网 ¥1 钓鱼链接和中转站暗改高倍率，自己搓了个清爽无广告的 AI 实时比价 + API 中转探活 + 跑付行情站\n\n平时买 Gemini Pro / Claude Max 成品号和挑 API 中转站总要翻半天，很多卡网挂着 ¥1 补差价引流，还有些中转站表面 1 元 1 刀背地里 5 倍扣费倍率。\n周末用 Next.js 搓了个实时巡检去噪面板「查AI价」：https://chaaijia.com\n1. 自动抓取多卡网现货底价，低于中位价 35% 的 ¥1 钓鱼单自动折叠；\n2. API 中转站每 20 分钟真实 HTTP 探活测延迟，直接按「充值汇率 × 模型倍率」算真实到手价；\n3. 顺带汇总了闲置 Claude Max / Gemini Ultra 额度的跑付收量行情。纯清爽白底无套路，欢迎大家体验提建议或提交靠谱源头店！`}
            />
          </section>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
