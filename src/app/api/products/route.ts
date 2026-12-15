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
  const products = await prisma.product.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { offers: true } } },
  });
  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const body = await req.json();
  if (!body.slug || !body.name || !body.brand) {
    return NextResponse.json({ error: "URL 别名(slug)、商品名称和品牌必填" }, { status: 400 });
  }
  const created = await prisma.product.create({
    data: {
      slug: String(body.slug)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-"),
      name: String(body.name).trim(),
      brand: String(body.brand).trim(),
      category: String(body.category || "成品号 / 代充").trim(),
      officialPriceCny: Number(body.officialPriceCny) || 145,
      officialPriceNote: String(body.officialPriceNote || "官方个人订阅").trim(),
      lowRegionNote: body.lowRegionNote ? String(body.lowRegionNote).trim() : null,
      summary: String(body.summary || "多卡网实时现货比价与渠道核验。").trim(),
      keywords: String(body.keywords || body.name).trim(),
      excludeKeywords: String(body.excludeKeywords || "").trim(),
      sortOrder: Number(body.sortOrder) || 10,
    },
  });
  return NextResponse.json({ ok: true, product: created });
}

export async function PUT(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "缺少 ID" }, { status: 400 });

  const updated = await prisma.product.update({
    where: { id: body.id },
    data: {
      name: body.name !== undefined ? String(body.name).trim() : undefined,
      brand: body.brand !== undefined ? String(body.brand).trim() : undefined,
      officialPriceCny:
        body.officialPriceCny !== undefined ? Number(body.officialPriceCny) : undefined,
      keywords: body.keywords !== undefined ? String(body.keywords).trim() : undefined,
      excludeKeywords:
        body.excludeKeywords !== undefined ? String(body.excludeKeywords).trim() : undefined,
      summary: body.summary !== undefined ? String(body.summary).trim() : undefined,
    },
  });
  return NextResponse.json({ ok: true, product: updated });
}

export async function DELETE(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
