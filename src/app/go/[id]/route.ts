import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const offer = await prisma.offer.findUnique({
    where: { id },
    include: { source: true },
  });

  if (!offer) {
    return NextResponse.redirect(new URL("/", _req.url));
  }

  // 若该渠道已被站长风控下架（如无担保个人独立站/疑似跑路站），立即阻断跳转并给出防骗拦截页！
  if (!offer.source.enabled) {
    const blockedHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>⛔ 风控拦截：该渠道已下架 - 查AI价 (ChaAIJia.com)</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #fef2f2; color: #0f172a; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:20px; }
    .card { max-width: 520px; background: #ffffff; border: 2px solid #fca5a5; border-radius: 24px; padding: 28px; box-shadow: 0 12px 32px rgba(220,38,38,0.12); }
    .tag { display:inline-block; font-size:12px; background:#fef2f2; color:#dc2626; border:1px solid #fca5a5; padding:4px 12px; border-radius:99px; margin-bottom:12px; font-weight:800; }
    a.btn { display:inline-block; background:#059669; color:#fff; text-decoration:none; padding:11px 20px; border-radius:12px; font-size:14px; font-weight:700; margin-top:12px; }
  </style>
</head>
<body>
  <div class="card">
    <span class="tag">⛔ 查AI价风控安全拦截</span>
    <h2 style="margin:0 0 10px;font-size:20px;color:#991b1b;">已为您阻断前往高风险独立网站</h2>
    <p style="color:#334155;font-size:14px;line-height:1.7;">
      您点击的渠道 <b>${offer.source.name}</b> 属于无第三方寄售平台压款担保的个人独立网站（或收到用户异常反馈），已被本站风控系统下架拉黑！
    </p>
    <p style="color:#065f46;background:#ecfdf5;border:1px solid #a7f3d0;padding:12px;border-radius:12px;font-size:13px;line-height:1.6;">
      🛡️ <b>安全建议</b>：请返回查AI价首页，仅在带有 <b>「16688平台担保」</b> 或 <b>「链动/寄售担保」</b> 标识的大平台担保店铺下单（平台压款结算、可投诉维权）。
    </p>
    <a class="btn" href="/">🛡️ 返回查AI价选购平台担保店 →</a>
  </div>
</body>
</html>`;
    return new NextResponse(blockedHtml, {
      status: 410,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const fromTag = _req.nextUrl.searchParams.get("from") || "direct";
  const referer = (_req.headers.get("referer") || "").slice(0, 120);
  console.log(JSON.stringify({ event: "outbound_click", kind: "offer", id: offer.id, source: offer.source.name, price: offer.priceCny, from: fromTag, referer, ts: new Date().toISOString() }));

  await Promise.all([
    prisma.offer
      .update({
        where: { id: offer.id },
        data: { clickCount: { increment: 1 } },
      })
      .catch(() => null),
    prisma.outboundClick
      .create({
        data: {
          kind: "offer",
          targetId: offer.productId || offer.id,
          targetName: offer.source.name,
          fromPage: fromTag.slice(0, 60),
        },
      })
      .catch(() => null),
  ]);

  let finalUrl = offer.targetUrl;
  if (offer.source.affParam) {
    try {
      const parsed = new URL(offer.targetUrl);
      const [k, v] = offer.source.affParam.split("=");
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
  <title>正在前往第三方渠道核验 - AI 价格雷达</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f8fafc; color: #0f172a; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:20px; }
    .card { max-width: 520px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 28px; box-shadow: 0 10px 30px rgba(15,23,42,0.06); }
    .tag { display:inline-block; font-size:12px; background:#ecfdf5; color:#047857; border:1px solid #a7f3d0; padding:3px 10px; border-radius:99px; margin-bottom:12px; font-weight:600; }
    code { display:block; background:#f1f5f9; border:1px solid #e2e8f0; padding:12px; border-radius:10px; color:#0369a1; word-break:break-all; margin:14px 0; font-size:13px; }
    a.btn { display:inline-block; background:#2563eb; color:#fff; text-decoration:none; padding:10px 18px; border-radius:10px; font-size:14px; font-weight:600; margin-top:8px; }
  </style>
</head>
<body>
  <div class="card">
    <span class="tag">✅ 导流点击 +1 & AFF 推广参数自动拼接成功</span>
    <h2 style="margin:0 0 8px;font-size:19px;">演示渠道跳转预览</h2>
    <p style="color:#475569;font-size:14px;line-height:1.6;">
      当前点击的是内置演示店铺 <b>${offer.source.name}</b>（累计导流点击 <b>${offer.clickCount + 1}</b> 次）。在后台替换为真实发卡站 URL 后，将直接 302 秒跳至：
    </p>
    <code>${finalUrl}</code>
    <p style="color:#b45309;background:#fffbeb;border:1px solid #fde68a;padding:10px;border-radius:8px;font-size:12px;">
      ⚠️ 风险提示：第三方渠道非官方直营，付款前请仔细核实商家质保口径与退款规则。
    </p>
    <a class="btn" href="javascript:history.back()">← 返回比价页</a>
  </div>
</body>
</html>`;
    return new NextResponse(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  return NextResponse.redirect(finalUrl);
}
