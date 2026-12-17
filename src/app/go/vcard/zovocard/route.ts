import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ZOVOCARD_URL = "https://zovocard.com/register?invite=FM2RZZUF";

export async function GET(req: NextRequest) {
  const fromTag = (req.nextUrl.searchParams.get("from") || "direct").slice(0, 60);
  const referer = (req.headers.get("referer") || "").slice(0, 120);
  console.log(
    JSON.stringify({
      event: "outbound_click",
      kind: "vcard",
      name: "ZovoCard",
      invite: "FM2RZZUF",
      from: fromTag,
      referer,
      ts: new Date().toISOString(),
    })
  );
  await prisma.outboundClick
    .create({
      data: {
        kind: "vcard",
        targetId: "zovocard",
        targetName: "ZovoCard 虚拟卡 (FM2RZZUF)",
        fromPage: fromTag,
      },
    })
    .catch(() => null);
  return NextResponse.redirect(ZOVOCARD_URL, 302);
}
