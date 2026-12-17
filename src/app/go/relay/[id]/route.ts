import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const relay = await prisma.apiRelay.findUnique({ where: { id } });

  if (!relay) {
    return NextResponse.redirect(new URL("/relays", _req.url));
  }

  const fromTag = _req.nextUrl.searchParams.get("from") || "direct";
  const referer = (_req.headers.get("referer") || "").slice(0, 120);
  console.log(JSON.stringify({ event: "outbound_click", kind: "relay", id: relay.id, name: relay.name, from: fromTag, referer, ts: new Date().toISOString() }));

  await Promise.all([
    prisma.apiRelay
      .update({
        where: { id: relay.id },
        data: { clickCount: { increment: 1 } },
      })
      .catch(() => null),
    prisma.outboundClick
      .create({
        data: {
          kind: "relay",
          targetId: relay.id,
          targetName: relay.name,
          fromPage: fromTag.slice(0, 60),
        },
      })
      .catch(() => null),
  ]);

  let finalUrl = relay.baseUrl;
  if (relay.affInviteParam) {
    try {
      const parsed = new URL(relay.baseUrl);
      const [k, v] = relay.affInviteParam.split("=");
      if (k && v) {
        parsed.searchParams.set(k.trim(), v.trim());
        finalUrl = parsed.toString();
      }
    } catch {
      // keep original
    }
  }

  if (finalUrl.includes(".example.com")) {
    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>正在前往 API 中转站 - AI 价格雷达</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f8fafc; color: #0f172a; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:20px; }
    .card { max-width: 520px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 28px; box-shadow: 0 10px 30px rgba(15,23,42,0.06); }
    .tag { display:inline-block; font-size:12px; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; padding:3px 10px; border-radius:99px; margin-bottom:12px; font-weight:600; }
    code { display:block; background:#f1f5f9; border:1px solid #e2e8f0; padding:12px; border-radius:10px; color:#0369a1; word-break:break-all; margin:14px 0; font-size:13px; }
    a.btn { display:inline-block; background:#2563eb; color:#fff; text-decoration:none; padding:10px 18px; border-radius:10px; font-size:14px; font-weight:600; margin-top:8px; }
  </style>
</head>
<body>
  <div class="card">
    <span class="tag">✅ 中转站导流点击 +1 & AFF 邀请参数拼接成功</span>
    <h2 style="margin:0 0 8px;font-size:19px;">演示 API 中转站跳转预览</h2>
    <p style="color:#475569;font-size:14px;line-height:1.6;">
      当前点击的是内置演示中转站 <b>${relay.name}</b>（累计点击 <b>${relay.clickCount + 1}</b> 次）。在后台录入你自己的真实中转站网址后，将直接 302 秒跳至：
    </p>
    <code>${finalUrl}</code>
    <a class="btn" href="javascript:history.back()">← 返回 API 中转站监测榜</a>
  </div>
</body>
</html>`;
    return new NextResponse(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  return NextResponse.redirect(finalUrl);
}
