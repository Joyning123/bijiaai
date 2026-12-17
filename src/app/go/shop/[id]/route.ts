import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const sub = await prisma.submission.findUnique({ where: { id } });
  if (!sub || sub.status !== "approved" || !sub.shopUrl) {
    return NextResponse.redirect(new URL("/shops", req.url));
  }
  const fromTag = (req.nextUrl.searchParams.get("from") || "shops_featured").slice(0, 60);
  await prisma.outboundClick
    .create({
      data: {
        kind: "official_shop",
        targetId: sub.id,
        targetName: sub.shopName,
        fromPage: fromTag,
      },
    })
    .catch(() => null);

  let dest = sub.shopUrl.trim();
  if (!/^https?:\/\//i.test(dest)) {
    dest = `https://${dest}`;
  }
  return NextResponse.redirect(dest, 302);
}
