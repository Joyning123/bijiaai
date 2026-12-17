"use client";

import { useEffect, useState } from "react";
import { Edit3, ExternalLink, FileText, Plus, Search, Trash2, X } from "lucide-react";

interface ArticleRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  contentMd: string;
  relatedProductId: string | null;
  sourceUrl: string | null;
  publishedAt: string;
}

export function AdminArticlesPanel({
  adminToken,
  products,
  onFlash,
}: {
  adminToken: string;
  products: Array<{ id: string; slug: string; name: string }>;
  onFlash: (msg: string) => void;
}) {
  const [articles, setArticles] = useState<ArticleRow[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [loading, setLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("选购避坑指南");
  const [summary, setSummary] = useState("");
  const [contentMd, setContentMd] = useState("");
  const [relatedProductId, setRelatedProductId] = useState("");
  const [pushSeo, setPushSeo] = useState(true);
  const [saving, setSaving] = useState(false);

  function headers(json = false): Record<string, string> {
    const h: Record<string, string> = {};
    if (json) h["Content-Type"] = "application/json";
    if (adminToken.trim()) h["x-admin-token"] = adminToken.trim();
    return h;
  }

  async function loadArticles(queryStr = q, categoryStr = cat) {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (queryStr.trim()) sp.set("q", queryStr.trim());
      if (categoryStr !== "all") sp.set("category", categoryStr);
      const res = await fetch(`/api/articles?${sp.toString()}`, { headers: headers() });
      if (res.ok) {
        const d = await res.json();
        setArticles(d.articles || []);
        setTotal(d.total || 0);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadArticles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat]);

  function openCreate() {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setCategory("选购避坑指南");
    setSummary("");
    setContentMd("## 一、核心结论\n\n在这里填写实测数据与对比结论...\n");
    setRelatedProductId("");
    setPushSeo(true);
    setModalOpen(true);
  }

  function openEdit(a: ArticleRow) {
    setEditingId(a.id);
    setTitle(a.title);
    setSlug(a.slug);
    setCategory(a.category);
    setSummary(a.summary);
    setContentMd(a.contentMd);
    setRelatedProductId(a.relatedProductId || "");
    setPushSeo(false);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/articles", {
        method: editingId ? "PUT" : "POST",
        headers: headers(true),
        body: JSON.stringify({
          id: editingId || undefined,
          slug: slug || undefined,
          title,
          category,
          summary,
          contentMd,
          relatedProductId: relatedProductId || null,
          pushSeo,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "保存失败");
      onFlash(editingId ? `✅ 已更新文章《${title}》` : `✅ 已发布新文章《${title}》${pushSeo ? "并自动推送 IndexNow！" : ""}`);
      setModalOpen(false);
      await loadArticles();
    } catch (err) {
      onFlash(`❌ ${err instanceof Error ? err.message : "保存失败"}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(a: ArticleRow) {
    if (!window.confirm(`确定删除文章《${a.title}》吗？`)) return;
    await fetch(`/api/articles?id=${a.id}`, { method: "DELETE", headers: headers() });
    onFlash(`已删除文章《${a.title}》`);
    await loadArticles();
  }

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-950 flex items-center gap-2">
              <FileText className="h-5 w-5 text-indigo-600" />
              AI 资讯与原创 SEO 攻略管理（共 {total} 篇）
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              支持搜索清洗 RSS 水帖、在线编辑文章正文、发布原创评测攻略并一键推送 IndexNow 加速收录
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
          >
            <Plus className="h-4 w-4" /> 发布原创 SEO 攻略
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") loadArticles(q, cat);
              }}
              placeholder="搜标题、摘要或 slug，按回车搜索..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="all">全部分类</option>
            <option value="选购避坑指南">选购避坑指南</option>
            <option value="深度评测">深度评测</option>
            <option value="每日行情日报">每日行情日报</option>
            <option value="国内AI热点">国内AI热点</option>
            <option value="海外AI前沿">海外AI前沿</option>
          </select>
          <button
            type="button"
            onClick={() => loadArticles(q, cat)}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            {loading ? "查询中..." : "搜索"}
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {articles.map((a) => (
            <div key={a.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                    {a.category}
                  </span>
                  <span className="text-[11px] text-slate-400 tnum">
                    {new Date(a.publishedAt).toISOString().slice(0, 10)}
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-950 break-words">{a.title}</div>
                <p className="text-xs text-slate-500 line-clamp-1">{a.summary}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 text-xs font-bold">
                <a
                  href={`/guides/${a.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-600 hover:bg-slate-50"
                >
                  预览 <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() => openEdit(a)}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-blue-700 hover:bg-blue-100"
                >
                  <Edit3 className="h-3.5 w-3.5" /> 编辑
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(a)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> 删除
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs overflow-y-auto"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-3.5 text-xs my-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-950">
                {editingId ? "编辑文章" : "发布原创 SEO 评测 / 避坑指南"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">文章标题 *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：2026 Codex 接码与 250 额度点数底价实测"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">分类</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                >
                  <option value="选购避坑指南">选购避坑指南</option>
                  <option value="深度评测">深度评测</option>
                  <option value="每日行情日报">每日行情日报</option>
                  <option value="国内AI热点">国内AI热点</option>
                  <option value="海外AI前沿">海外AI前沿</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">关联标准 SKU（文末挂实时底价）</label>
                <select
                  value={relatedProductId}
                  onChange={(e) => setRelatedProductId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                >
                  <option value="">不关联特定商品</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              {!editingId && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">自定义 URL Slug（留空自动生成）</label>
                  <input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="codex-guide-2026"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">SEO 摘要（Meta Description）</label>
              <input
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="100字以内概括核心看点..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Markdown 正文 *</label>
              <textarea
                required
                rows={10}
                value={contentMd}
                onChange={(e) => setContentMd(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 font-bold text-emerald-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pushSeo}
                  onChange={(e) => setPushSeo(e.target.checked)}
                  className="h-4 w-4 rounded"
                />
                保存后自动推送 IndexNow (Bing / ChatGPT Search)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-5 py-2 font-bold text-white hover:bg-blue-700"
                >
                  {saving ? "保存中..." : "发布保存"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
