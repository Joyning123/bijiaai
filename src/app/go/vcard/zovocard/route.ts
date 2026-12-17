import { NextRequest, NextResponse } from "next/server";

const ZOVOCARD_URL = "https://zovocard.com/register?invite=FM2RZZUF";

export async function GET(req: NextRequest) {
  const fromTag = req.nextUrl.searchParams.get("from") || "direct";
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
  return NextResponse.redirect(ZOVOCARD_URL, 302);
}
