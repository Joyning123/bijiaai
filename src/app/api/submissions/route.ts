import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidateCache } from "@/lib/cache";
import { isAdminRequest } from "@/lib/admin-auth";
import { collectAndSaveSource } from "@/lib/collectors";
import { probeSingleRelay } from "@/lib/collectors/relay-prober";
import { normalizeUrlKey } from "@/lib/approved-directory";

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const since30d = new Date(Date.now() - 30 * 86400_000);
  const [submissions, clicks] = await Promise.all([
    prisma.submission.findMany({
      orderBy: [{ status: "desc" }, { isPinned: "desc" }, { sortOrder: "desc" }, { createdAt: "desc" }],
    }),
    prisma.outboundClick
      .groupBy({
        by: ["targetId"],
        where: { kind: "official_shop", createdAt: { gte: since30d } },
        _count: { id: true },
      })
      .catch(() => []),
  ]);
  const clickMap = new Map(clicks.map((c) => [c.targetId, c._count.id]));
  return NextResponse.json({
    submissions: submissions.map((s) => ({
      ...s,
      clickCount30d: clickMap.get(s.id) ?? 0,
    })),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { subType, shopName, shopUrl, templateType, contact, note } = body;
    if (!shopName || !contact) {
      return NextResponse.json({ error: "名称和联系方式为必填项" }, { status: 400 });
    }
    const created = await prisma.submission.create({
      data: {
        subType: String(subType || "shop"),
        shopName: String(shopName).trim().slice(0, 60),
        shopUrl: String(shopUrl || "").trim().slice(0, 250),
        templateType: String(templateType || "自动识别").trim(),
        contact: String(contact).trim().slice(0, 80),
        note: note ? String(note).trim().slice(0, 300) : null,
      },
    });
    invalidateCache("submissions:");
    return NextResponse.json({ ok: true, submission: created });
  } catch {
    return NextResponse.json({ error: "提交失败，请稍后重试" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const body = await req.json();
  const { id, action } = body as { id: string; action: "approve" | "reject" | "pending" };

  const sub = await prisma.submission.findUnique({ where: { id } });
  if (!sub) {
    return NextResponse.json({ error: "未找到提交记录" }, { status: 404 });
  }

  let autoActionNote = "";

  if (action === "approve") {
    const urlKey = normalizeUrlKey(sub.shopUrl);
    if (sub.subType === "relay" || sub.templateType === "API中转站") {
      const existingRelays = await prisma.apiRelay.findMany({ select: { id: true, baseUrl: true } });
      const hit = existingRelays.find((r) => normalizeUrlKey(r.baseUrl) === urlKey && urlKey);
      let relayId = hit?.id;
      if (!relayId) {
        const created = await prisma.apiRelay.create({
          data: {
            name: sub.shopName,
            baseUrl: sub.shopUrl || "https://example.com",
            probeUrl: sub.shopUrl ? `${sub.shopUrl.replace(/\/$/, "")}/api/status` : "https://example.com",
            rechargeRateCny: 1.0,
            modelsSupported: "Claude, GPT, Gemini, DeepSeek",
            channelSource: sub.note || "第三方中转网关",
            contact: sub.contact,
            enabled: true,
          },
        });
        relayId = created.id;
        autoActionNote = "已入库 API 中转榜并后台启动探活";
      } else {
        await prisma.apiRelay.update({ where: { id: relayId }, data: { enabled: true } });
        autoActionNote = "检测到同域名中转已存在，已自动去重并重新启用";
      }
      if (relayId) {
        probeSingleRelay(relayId).catch(() => null);
      }
    } else if (sub.subType === "paofu" || sub.templateType === "跑付号台") {
      const existingPf = await prisma.paofuBoard.findFirst({ where: { name: sub.shopName } });
      if (!existingPf) {
        await prisma.paofuBoard.create({
          data: {
            platform: sub.shopName.toLowerCase().includes("gemini") ? "Gemini" : "Claude",
            name: sub.shopName,
            status: "收量中",
            priceSummary: sub.note || "按实际消耗结算（详见客服对接）",
            unitPriceCny: 3.0,
            settlement: "24H 随时结算",
            bizType: "Coding / 蒸馏",
            models: "全模型",
            plans: "Pro, Max 5x/20x",
            requirement: sub.note || "合作前请先与号台核对支持套餐与结算口径。",
            targetUrl: sub.shopUrl || null,
            contact: sub.contact,
          },
        });
      }
      autoActionNote = "已上架跑付收量看板";
    } else {
      const existingSources = await prisma.source.findMany({ select: { id: true, baseUrl: true, scrapeUrl: true } });
      const hit = existingSources.find(
        (s) => urlKey && (normalizeUrlKey(s.scrapeUrl) === urlKey || normalizeUrlKey(s.baseUrl) === urlKey)
      );
      let sourceId = hit?.id;
      if (!sourceId && sub.shopUrl) {
        const adapterMap: Record<string, string> = {
          独角数卡: "dujiaoka",
          链动小铺: "auto",
          异次元: "acgfaka",
          动态网页: "firecrawl",
        };
        const created = await prisma.source.create({
          data: {
            name: sub.shopName,
            baseUrl: sub.shopUrl,
            scrapeUrl: sub.shopUrl,
            adapterType: adapterMap[sub.templateType] || "auto",
            merchantContact: sub.contact,
            enabled: true,
          },
        });
        sourceId = created.id;
        autoActionNote = "已加入 24/7 自动采集源并启动首次抓取";
      } else if (sourceId) {
        await prisma.source.update({
          where: { id: sourceId },
          data: { name: sub.shopName, merchantContact: sub.contact, enabled: true },
        });
        autoActionNote = "检测到同店采集源已存在，已自动去重并触发刷新";
      }
      if (sourceId) {
        collectAndSaveSource(sourceId).catch(() => null);
      }
    }
    await prisma.submission.update({ where: { id }, data: { status: "approved" } });
  } else if (action === "pending") {
    await prisma.submission.update({ where: { id }, data: { status: "pending", isPinned: false } });
    autoActionNote = "已暂存下架（保留历史记录）";
  } else {
    await prisma.submission.update({ where: { id }, data: { status: "rejected", isPinned: false } });
    autoActionNote = "已驳回该申请";
  }

  invalidateCache();
  return NextResponse.json({ ok: true, message: autoActionNote });
}

export async function PUT(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const body = await req.json();
  const { id, shopName, shopUrl, subType, templateType, contact, note, isPinned, sortOrder, expiresAt, status } = body;
  if (!id) {
    return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (shopName !== undefined) data.shopName = String(shopName).trim().slice(0, 60);
  if (shopUrl !== undefined) data.shopUrl = String(shopUrl).trim().slice(0, 250);
  if (subType !== undefined) data.subType = String(subType);
  if (templateType !== undefined) data.templateType = String(templateType).trim();
  if (contact !== undefined) data.contact = String(contact).trim().slice(0, 80);
  if (note !== undefined) data.note = note ? String(note).trim().slice(0, 300) : null;
  if (isPinned !== undefined) data.isPinned = Boolean(isPinned);
  if (sortOrder !== undefined) data.sortOrder = Number(sortOrder) || 0;
  if (status !== undefined) data.status = String(status);
  if (expiresAt !== undefined) {
    data.expiresAt = expiresAt ? new Date(String(expiresAt)) : null;
  }

  const updated = await prisma.submission.update({ where: { id }, data });
  invalidateCache();
  return NextResponse.json({ ok: true, submission: updated });
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
  }
  await prisma.submission.delete({ where: { id } });
  invalidateCache();
  return NextResponse.json({ ok: true });
}
