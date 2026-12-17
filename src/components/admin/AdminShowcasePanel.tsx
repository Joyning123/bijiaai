"use client";

import { useState } from "react";
import { Award, Calendar, Check, Edit3, ExternalLink, Pin, RefreshCw, Trash2, X } from "lucide-react";

export interface AdminSubmissionRow {
  id: string;
  subType: string;
  shopName: string;
  shopUrl: string;
  templateType: string;
  contact: string;
  note: string | null;
  status: string;
  isPinned?: boolean;
  sortOrder?: number;
  expiresAt?: string | null;
  clickCount30d?: number;
  createdAt?: string;
}

export function AdminShowcasePanel({
  adminToken,
  submissions,
  onReload,
  onFlash,
}: {
  adminToken: string;
  submissions: AdminSubmissionRow[];
  onReload: () => Promise<void>;
  onFlash: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [editing, setEditing] = useState<AdminSubmissionRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [fName, setFName] = useState("");
  const [fUrl, setFUrl] = useState("");
  const [fType, setFType] = useState("shop");
  const [fTpl, setFTpl] = useState("自动识别");
  const [fContact, setFContact] = useState("");
  const [fNote, setFNote] = useState("");
  const [fPinned, setFPinned] = useState(false);
  const [fSort, setFSort] = useState("0");
  const [fExpires, setFExpires] = useState("");
  const [fStatus, setFStatus] = useState("approved");

  function authHeaders(): Record<string, string> {
    const h: Record<string, string> = { "Content-Type": "application/json" };
    if (adminToken.trim()) h["x-admin-token"] = adminToken.trim();
    return h;
  }

  const pendingList = submissions.filter((s) => s.status === "pending");
  const approvedList = submissions.filter((s) => s.status === "approved");
  const filtered = submissions.filter((s) => (filter === "all" ? true : s.status === filter));

  function openEdit(s: AdminSubmissionRow) {
    setEditing(s);
    setFName(s.shopName);
    setFUrl(s.shopUrl || "");
    setFType(s.subType || "shop");
    setFTpl(s.templateType || "自动识别");
    setFContact(s.contact || "");
    setFNote(s.note || "");
    setFPinned(Boolean(s.isPinned));
    setFSort(String(s.sortOrder ?? 0));
    setFExpires(s.expiresAt ? new Date(s.expiresAt).toISOString().slice(0, 10) : "");
    setFStatus(s.status || "approved");
  }

  async function handleAction(id: string, action: "approve" | "reject" | "pending") {
    setSaving(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ id, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "操作失败");
      onFlash(
        action === "approve"
          ? `✅ 已批准上架！${data.message || "缓存已秒清，首页与 /shops 展位已即时更新"}`
          : action === "pending"
            ? "已下架暂存（保留记录，前台不再展示）"
            : "已驳回该申请"
      );
      await onReload();
    } catch (e) {
      onFlash(`❌ ${e instanceof Error ? e.message : "操作失败"}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePin(s: AdminSubmissionRow) {
    setSaving(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ id: s.id, isPinned: !s.isPinned }),
      });
      if (!res.ok) throw new Error("更新置顶失败");
      onFlash(!s.isPinned ? `📌 已置顶「${s.shopName}」至首页与收录专区最前位！` : `已取消置顶「${s.shopName}」`);
      await onReload();
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({
          id: editing.id,
          shopName: fName,
          shopUrl: fUrl,
          subType: fType,
          templateType: fTpl,
          contact: fContact,
          note: fNote,
          isPinned: fPinned,
          sortOrder: parseInt(fSort, 10) || 0,
          expiresAt: fExpires ? `${fExpires}T23:59:59.000Z` : null,
          status: fStatus,
        }),
      });
      if (!res.ok) throw new Error("保存展位失败");
      onFlash(`✅ 已保存「${fName}」展位配置，前台缓存已秒清即时生效！`);
      setEditing(null);
      await onReload();
    } catch (err) {
      onFlash(`❌ ${err instanceof Error ? err.message : "保存失败"}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("确定彻底删除这条收录记录吗？")) return;
    const h: Record<string, string> = {};
    if (adminToken.trim()) h["x-admin-token"] = adminToken.trim();
    await fetch(`/api/submissions?id=${id}`, { method: "DELETE", headers: h });
    onFlash("已删除该条收录记录并刷新缓存。");
    await onReload();
  }

  return (
    <div className="space-y-5">
      {/* Pending Queue Highlight */}
      {pendingList.length > 0 && (
        <section className="rounded-3xl border-2 border-amber-300 bg-amber-50/70 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-amber-950">
              🔔 待审核入驻申请 ({pendingList.length} 条)
            </h2>
            <span className="text-xs text-amber-800">
              点击「批准上线」自动去重入爬虫 + 触发首次抓取 + 秒清缓存上线展位
            </span>
          </div>
          <div className="space-y-2.5">
            {pendingList.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl border border-amber-200 bg-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm text-slate-950">{s.shopName}</strong>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                      {s.subType === "relay" ? "API 中转" : s.subType === "paofu" ? "跑付台" : "发卡店"} · {s.templateType}
                    </span>
                    <span className="text-xs font-bold text-blue-700">{s.contact}</span>
                  </div>
                  <div className="text-xs text-blue-600 break-all">{s.shopUrl}</div>
                  {s.note && <p className="text-xs text-slate-600">{s.note}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-2 text-xs">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleAction(s.id, "approve")}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 font-bold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" /> 批准并立即上线
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleAction(s.id, "reject")}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-bold text-rose-700 hover:bg-rose-100"
                  >
                    驳回
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Official Showcase Slot Manager */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-950 flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-500" />
              官方认证收录展位管理（在展 {approvedList.length} / 共 {submissions.length} 条）
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              支持编辑展位介绍、一键置顶到首页最前排、设置合作到期提醒、一键下架暂存，并查看每个展位近 30 天真实点击量
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            {[
              { k: "all", label: `全部 (${submissions.length})` },
              { k: "approved", label: `在展 (${approvedList.length})` },
              { k: "pending", label: `待审/暂存 (${pendingList.length})` },
              { k: "rejected", label: `已驳回 (${submissions.filter((x) => x.status === "rejected").length})` },
            ].map((item) => (
              <button
                key={item.k}
                type="button"
                onClick={() => setFilter(item.k as typeof filter)}
                className={`rounded-xl px-3 py-1.5 transition ${
                  filter === item.k
                    ? "bg-slate-950 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onReload}
              className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
              title="刷新"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {filtered.map((s) => {
            const expStr = s.expiresAt ? new Date(s.expiresAt).toISOString().slice(0, 10) : null;
            const isExpiringSoon =
              s.expiresAt && new Date(s.expiresAt).getTime() <= Date.now() + 7 * 86400_000;
            return (
              <div
                key={s.id}
                className={`rounded-2xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                  s.isPinned
                    ? "border-amber-300 bg-amber-50/40"
                    : "border-slate-200 bg-white hover:bg-slate-50/50"
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {s.isPinned && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                        📌 置顶
                      </span>
                    )}
                    <strong className="text-sm text-slate-950">{s.shopName}</strong>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        s.status === "approved"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : s.status === "rejected"
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-amber-200 bg-amber-50 text-amber-700"
                      }`}
                    >
                      {s.status === "approved" ? "✓ 在展" : s.status === "rejected" ? "已驳回" : "待审/暂存"}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600">
                      {s.subType === "relay" ? "API中转" : s.subType === "paofu" ? "跑付台" : "发卡店"} · 权重 {s.sortOrder ?? 0}
                    </span>
                    <span className="rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10.5px] font-bold text-blue-700 tnum">
                      30日点击 {s.clickCount30d ?? 0}
                    </span>
                    {expStr && (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                          isExpiringSoon
                            ? "bg-rose-100 text-rose-700 border border-rose-200"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <Calendar className="h-3 w-3" /> 到期 {expStr}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <a
                      href={s.shopUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline inline-flex items-center gap-0.5 break-all"
                    >
                      {s.shopUrl} <ExternalLink className="h-3 w-3" />
                    </a>
                    <span>·</span>
                    <span className="font-semibold text-slate-700">联系：{s.contact}</span>
                  </div>
                  {s.note && <p className="text-xs text-slate-600 line-clamp-2">{s.note}</p>}
                </div>

                <div className="flex flex-wrap shrink-0 items-center gap-1.5 text-xs font-bold">
                  {s.status === "approved" && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleTogglePin(s)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 transition ${
                        s.isPinned
                          ? "border-amber-400 bg-amber-100 text-amber-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" /> {s.isPinned ? "取消置顶" : "置顶"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-blue-700 hover:bg-blue-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> 编辑展位
                  </button>
                  {s.status === "approved" ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleAction(s.id, "pending")}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-slate-600 hover:bg-slate-100"
                    >
                      下架
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleAction(s.id, "approve")}
                      className="rounded-xl bg-emerald-600 px-2.5 py-1.5 text-white hover:bg-emerald-700"
                    >
                      上架
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(s.id)}
                    className="rounded-xl border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                    title="彻底删除"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-950">编辑官方收录展位</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">商家 / 展位名称 *</label>
                <input
                  required
                  value={fName}
                  onChange={(e) => setFName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">渠道类型</label>
                <select
                  value={fType}
                  onChange={(e) => setFType(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                >
                  <option value="shop">担保发卡店</option>
                  <option value="relay">API 中转站</option>
                  <option value="paofu">跑付收量台</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">目标跳转网址 *</label>
              <input
                required
                value={fUrl}
                onChange={(e) => setFUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">客服联系方式</label>
                <input
                  value={fContact}
                  onChange={(e) => setFContact(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">展位状态</label>
                <select
                  value={fStatus}
                  onChange={(e) => setFStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                >
                  <option value="approved">✓ 在展（公开露出）</option>
                  <option value="pending">暂存下架</option>
                  <option value="rejected">已驳回</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <label className="inline-flex items-center gap-2 font-bold text-slate-800 pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fPinned}
                  onChange={(e) => setFPinned(e.target.checked)}
                  className="h-4 w-4 rounded"
                />
                📌 首页置顶展示
              </label>
              <div>
                <label className="block font-bold text-slate-700 mb-1">排序权重（越大越靠前）</label>
                <input
                  type="number"
                  value={fSort}
                  onChange={(e) => setFSort(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">合作到期日（选填）</label>
                <input
                  type="date"
                  value={fExpires}
                  onChange={(e) => setFExpires(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">展位推介文案（前台卡片直接显示）</label>
              <textarea
                rows={3}
                value={fNote}
                onChange={(e) => setFNote(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-2 font-bold text-white hover:bg-blue-700"
              >
                {saving ? "保存中..." : "保存并立即生效"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
