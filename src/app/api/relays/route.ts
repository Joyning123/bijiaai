import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { probeSingleRelay } from "@/lib/collectors/relay-prober";

function checkAdmin(req: NextRequest): boolean {
  const token = req.headers.get("x-admin-token") || "";
  const expected = process.env.ADMIN_TOKEN || "admin888";
  return token === expected;
}

export async function GET(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const relays = await prisma.apiRelay.findMany({
    orderBy: [{ isFeatured: "desc" }, { rechargeRateCny: "asc" }],
  });
  return NextResponse.json({ relays });
}

export async function POST(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  try {
    const body = await req.json();
    if (!body.name || !body.baseUrl) {
      return NextResponse.json({ error: "中转站名称与网址必填" }, { status: 400 });
    }
    const baseUrl = String(body.baseUrl).trim();
    const created = await prisma.apiRelay.create({
      data: {
        name: String(body.name).trim(),
        baseUrl,
        probeUrl: String(body.probeUrl || baseUrl).trim(),
        rechargeRateCny: Number(body.rechargeRateCny) || 2.0,
        claudeRatio: Number(body.claudeRatio) || 1.0,
        gptRatio: Number(body.gptRatio) || 1.0,
        geminiRatio: Number(body.geminiRatio) || 1.0,
        modelsSupported: String(body.modelsSupported || "Claude, GPT, Gemini, DeepSeek").trim(),
        channelSource: String(body.channelSource || "官方直连 / 企业混池").trim(),
        freeCreditNote: body.freeCreditNote ? String(body.freeCreditNote).trim() : null,
        affInviteParam: body.affInviteParam ? String(body.affInviteParam).trim() : null,
        contact: body.contact ? String(body.contact).trim() : null,
        isFeatured: Boolean(body.isFeatured),
      },
    });

    await probeSingleRelay(created.id).catch(() => null);
    return NextResponse.json({ ok: true, relay: created });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "新增中转站失败" },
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

  const updated = await prisma.apiRelay.update({
    where: { id: body.id },
    data: {
      name: body.name !== undefined ? String(body.name).trim() : undefined,
      baseUrl: body.baseUrl !== undefined ? String(body.baseUrl).trim() : undefined,
      probeUrl: body.probeUrl !== undefined ? String(body.probeUrl).trim() : undefined,
      rechargeRateCny:
        body.rechargeRateCny !== undefined ? Number(body.rechargeRateCny) : undefined,
      claudeRatio: body.claudeRatio !== undefined ? Number(body.claudeRatio) : undefined,
      gptRatio: body.gptRatio !== undefined ? Number(body.gptRatio) : undefined,
      geminiRatio: body.geminiRatio !== undefined ? Number(body.geminiRatio) : undefined,
      modelsSupported:
        body.modelsSupported !== undefined ? String(body.modelsSupported).trim() : undefined,
      channelSource:
        body.channelSource !== undefined ? String(body.channelSource).trim() : undefined,
      freeCreditNote:
        body.freeCreditNote !== undefined
          ? body.freeCreditNote
            ? String(body.freeCreditNote).trim()
            : null
          : undefined,
      affInviteParam:
        body.affInviteParam !== undefined
          ? body.affInviteParam
            ? String(body.affInviteParam).trim()
            : null
          : undefined,
      contact:
        body.contact !== undefined
          ? body.contact
            ? String(body.contact).trim()
            : null
          : undefined,
      isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : undefined,
      enabled: body.enabled !== undefined ? Boolean(body.enabled) : undefined,
    },
  });

  return NextResponse.json({ ok: true, relay: updated });
}

export async function DELETE(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "缺少 ID" }, { status: 400 });
  await prisma.apiRelay.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
