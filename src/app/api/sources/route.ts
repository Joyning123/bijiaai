import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { collectAndSaveSource } from "@/lib/collectors";

function checkAdmin(req: NextRequest): boolean {
  const token = req.headers.get("x-admin-token") || "";
  const expected = process.env.ADMIN_TOKEN || "admin888";
  return token === expected;
}

export async function GET(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const sources = await prisma.source.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { offers: true } },
    },
  });
  return NextResponse.json({ sources });
}

export async function POST(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      name,
      baseUrl,
      scrapeUrl,
      adapterType,
      scrapeConfig,
      affParam,
      merchantContact,
      autoCollect,
    } = body;

    if (!name || !scrapeUrl) {
      return NextResponse.json({ error: "店铺名称和采集 URL 必填" }, { status: 400 });
    }

    const created = await prisma.source.create({
      data: {
        name: String(name).trim(),
        baseUrl: String(baseUrl || scrapeUrl).trim(),
        scrapeUrl: String(scrapeUrl).trim(),
        adapterType: String(adapterType || "auto"),
        scrapeConfig: scrapeConfig ? String(scrapeConfig).trim() : null,
        affParam: affParam ? String(affParam).trim() : null,
        merchantContact: merchantContact ? String(merchantContact).trim() : null,
      },
    });

    let collectResult = null;
    if (autoCollect) {
      try {
        collectResult = await collectAndSaveSource(created.id);
      } catch (e) {
        collectResult = { error: e instanceof Error ? e.message : String(e) };
      }
    }

    return NextResponse.json({ source: created, collectResult });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "创建渠道失败" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      id,
      name,
      scrapeUrl,
      adapterType,
      scrapeConfig,
      affParam,
      merchantContact,
      enabled,
    } = body;

    if (!id) {
      return NextResponse.json({ error: "缺少渠道 ID" }, { status: 400 });
    }

    const updated = await prisma.source.update({
      where: { id },
      data: {
        name: name !== undefined ? String(name).trim() : undefined,
        baseUrl: scrapeUrl !== undefined ? String(scrapeUrl).trim() : undefined,
        scrapeUrl: scrapeUrl !== undefined ? String(scrapeUrl).trim() : undefined,
        adapterType: adapterType !== undefined ? String(adapterType) : undefined,
        scrapeConfig:
          scrapeConfig !== undefined
            ? scrapeConfig
              ? String(scrapeConfig).trim()
              : null
            : undefined,
        affParam:
          affParam !== undefined ? (affParam ? String(affParam).trim() : null) : undefined,
        merchantContact:
          merchantContact !== undefined
            ? merchantContact
              ? String(merchantContact).trim()
              : null
            : undefined,
        enabled: enabled !== undefined ? Boolean(enabled) : undefined,
      },
    });

    return NextResponse.json({ ok: true, source: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "更新渠道失败" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "缺少渠道 ID" }, { status: 400 });
  }

  await prisma.source.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
