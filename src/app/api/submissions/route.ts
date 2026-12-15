import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function checkAdmin(req: NextRequest): boolean {
  const token = req.headers.get("x-admin-token") || "";
  const expected = process.env.ADMIN_TOKEN || "admin888";
  return token === expected;
}

export async function GET(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const submissions = await prisma.submission.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ submissions });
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
    return NextResponse.json({ ok: true, submission: created });
  } catch {
    return NextResponse.json({ error: "提交失败，请稍后重试" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const body = await req.json();
  const { id, action } = body as { id: string; action: "approve" | "reject" };

  const sub = await prisma.submission.findUnique({ where: { id } });
  if (!sub) {
    return NextResponse.json({ error: "未找到提交记录" }, { status: 404 });
  }

  if (action === "approve") {
    if (sub.subType === "relay" || sub.templateType === "API中转站") {
      await prisma.apiRelay.create({
        data: {
          name: sub.shopName,
          baseUrl: sub.shopUrl || "https://example.com",
          probeUrl: sub.shopUrl ? `${sub.shopUrl.replace(/\/$/, "")}/api/status` : "https://example.com",
          rechargeRateCny: 2.0,
          modelsSupported: "Claude, GPT, Gemini, DeepSeek",
          channelSource: sub.note || "第三方中转网关",
          contact: sub.contact,
        },
      });
    } else if (sub.subType === "paofu" || sub.templateType === "跑付号台") {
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
    } else {
      const adapterMap: Record<string, string> = {
        独角数卡: "dujiaoka",
        链动小铺: "json_api",
        异次元: "acgfaka",
        动态网页: "firecrawl",
      };
      await prisma.source.create({
        data: {
          name: sub.shopName,
          baseUrl: sub.shopUrl,
          scrapeUrl: sub.shopUrl,
          adapterType: adapterMap[sub.templateType] || "auto",
          merchantContact: sub.contact,
        },
      });
    }
    await prisma.submission.update({ where: { id }, data: { status: "approved" } });
  } else {
    await prisma.submission.update({ where: { id }, data: { status: "rejected" } });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
  }
  await prisma.submission.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
