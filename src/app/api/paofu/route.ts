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
  const boards = await prisma.paofuBoard.findMany({
    orderBy: [{ sortOrder: "asc" }, { unitPriceCny: "desc" }],
  });
  return NextResponse.json({ boards });
}

export async function POST(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      platform,
      name,
      status,
      priceSummary,
      unitPriceCny,
      settlement,
      bizType,
      models,
      plans,
      requirement,
      targetUrl,
      contact,
      sortOrder,
    } = body;

    if (!name || !priceSummary || !contact) {
      return NextResponse.json({ error: "号台名称、报价说明与对接联系方式必填" }, { status: 400 });
    }

    const created = await prisma.paofuBoard.create({
      data: {
        platform: String(platform || "Claude"),
        name: String(name).trim(),
        status: String(status || "收量中"),
        priceSummary: String(priceSummary).trim(),
        unitPriceCny: Number(unitPriceCny) || 2.5,
        settlement: String(settlement || "24H 随时结算"),
        bizType: String(bizType || "Coding / 蒸馏"),
        models: String(models || "全模型"),
        plans: String(plans || "Pro, Max"),
        requirement: String(requirement || "支持稳定合作，随时结算"),
        targetUrl: targetUrl ? String(targetUrl).trim() : null,
        contact: String(contact).trim(),
        sortOrder: sortOrder !== undefined ? Number(sortOrder) : 10,
      },
    });

    return NextResponse.json({ ok: true, board: created });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "新增号台失败" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "缺少 ID" }, { status: 400 });

  const updated = await prisma.paofuBoard.update({
    where: { id: body.id },
    data: {
      platform: body.platform !== undefined ? String(body.platform) : undefined,
      name: body.name !== undefined ? String(body.name).trim() : undefined,
      status: body.status !== undefined ? String(body.status) : undefined,
      priceSummary:
        body.priceSummary !== undefined ? String(body.priceSummary).trim() : undefined,
      unitPriceCny:
        body.unitPriceCny !== undefined ? Number(body.unitPriceCny) : undefined,
      settlement:
        body.settlement !== undefined ? String(body.settlement).trim() : undefined,
      bizType: body.bizType !== undefined ? String(body.bizType).trim() : undefined,
      models: body.models !== undefined ? String(body.models).trim() : undefined,
      plans: body.plans !== undefined ? String(body.plans).trim() : undefined,
      targetUrl:
        body.targetUrl !== undefined
          ? body.targetUrl
            ? String(body.targetUrl).trim()
            : null
          : undefined,
      contact: body.contact !== undefined ? String(body.contact).trim() : undefined,
      requirement:
        body.requirement !== undefined ? String(body.requirement).trim() : undefined,
      sortOrder:
        body.sortOrder !== undefined ? Number(body.sortOrder) : undefined,
    },
  });
  return NextResponse.json({ ok: true, board: updated });
}

export async function PATCH(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const body = await req.json();
  const { id, status } = body as { id: string; status: string };
  const updated = await prisma.paofuBoard.update({
    where: { id },
    data: { status },
  });
  return NextResponse.json({ ok: true, board: updated });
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
  await prisma.paofuBoard.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
