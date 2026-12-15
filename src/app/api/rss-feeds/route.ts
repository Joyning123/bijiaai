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
  const feeds = await prisma.rssFeed.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ feeds });
}

export async function POST(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const body = await req.json();
  if (!body.name || !body.url) {
    return NextResponse.json({ error: "RSS 源名称和地址必填" }, { status: 400 });
  }
  const created = await prisma.rssFeed.create({
    data: {
      name: String(body.name).trim(),
      url: String(body.url).trim(),
      category: String(body.category || "海外AI快讯").trim(),
      enabled: true,
    },
  });
  return NextResponse.json({ ok: true, feed: created });
}

export async function PUT(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const body = await req.json();
  if (!body.id) {
    return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
  }
  const updated = await prisma.rssFeed.update({
    where: { id: body.id },
    data: {
      name: body.name !== undefined ? String(body.name).trim() : undefined,
      url: body.url !== undefined ? String(body.url).trim() : undefined,
      category: body.category !== undefined ? String(body.category).trim() : undefined,
      enabled: body.enabled !== undefined ? Boolean(body.enabled) : undefined,
    },
  });
  return NextResponse.json({ ok: true, feed: updated });
}

export async function DELETE(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
  await prisma.rssFeed.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
