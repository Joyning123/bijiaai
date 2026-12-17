import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidateCache } from "@/lib/cache";
import { isAdminRequest } from "@/lib/admin-auth";
import { collectAndSaveSource } from "@/lib/collectors";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }
  const body = (await req.json()) as { action?: string };
  const action = body?.action;

  if (action === "disable_zero_offers") {
    const zeros = await prisma.source.findMany({
      where: { enabled: true, offers: { none: {} } },
      select: { id: true },
    });
    if (zeros.length > 0) {
      await prisma.source.updateMany({
        where: { id: { in: zeros.map((z) => z.id) } },
        data: { enabled: false },
      });
      invalidateCache();
    }
    return NextResponse.json({ ok: true, affected: zeros.length, message: `已一键停用 ${zeros.length} 家 0 报价死店` });
  }

  if (action === "disable_failed") {
    const res = await prisma.source.updateMany({
      where: { enabled: true, lastStatus: "error" },
      data: { enabled: false },
    });
    invalidateCache();
    return NextResponse.json({ ok: true, affected: res.count, message: `已停用 ${res.count} 家报错故障店` });
  }

  if (action === "recollect_failed") {
    const failed = await prisma.source.findMany({
      where: { enabled: true, lastStatus: "error" },
      select: { id: true },
      take: 15,
    });
    for (const s of failed) {
      collectAndSaveSource(s.id).catch(() => null);
    }
    return NextResponse.json({ ok: true, affected: failed.length, message: `已在后台重新触发 ${failed.length} 家故障店抓取` });
  }

  return NextResponse.json({ error: "未知批量操作" }, { status: 400 });
}
