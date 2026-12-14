import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function checkAdmin(req: NextRequest): boolean {
  const token = req.headers.get("x-admin-token") || "";
  const expected = process.env.ADMIN_TOKEN || "admin888";
  return token === expected;
}

export async function GET(req: NextRequest) {
  const setting = await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  // 非管理员请求时隐藏敏感 API Key 字段
  if (!checkAdmin(req)) {
    return NextResponse.json({
      setting: {
        ...setting,
        firecrawlApiKey: setting.firecrawlApiKey ? "******" : "",
        llmApiKey: setting.llmApiKey ? "******" : "",
      },
    });
  }

  return NextResponse.json({ setting });
}

export async function PUT(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const body = await req.json();
  const existing = await prisma.siteSetting.findUnique({ where: { id: "default" } });

  const nextFirecrawlKey =
    body.firecrawlApiKey === "******"
      ? existing?.firecrawlApiKey || ""
      : String(body.firecrawlApiKey || "").trim();

  const nextLlmKey =
    body.llmApiKey === "******"
      ? existing?.llmApiKey || ""
      : String(body.llmApiKey || "").trim();

  const data = {
    siteName: String(body.siteName || "AI 价格雷达").trim(),
    telegramUser: String(body.telegramUser || "").trim(),
    telegramGroup: String(body.telegramGroup || "").trim(),
    qqGroup: String(body.qqGroup || "").trim(),
    wechatId: String(body.wechatId || "").trim(),
    wechatQrUrl: String(body.wechatQrUrl || "").trim(),
    contactEmail: String(body.contactEmail || "").trim(),
    contactNote: String(body.contactNote || "").trim(),
    announcement: String(body.announcement || "").trim(),
    autoCollectEnabled: Boolean(body.autoCollectEnabled),
    autoCollectMinutes: Math.max(5, Number(body.autoCollectMinutes) || 20),
    firecrawlApiKey: nextFirecrawlKey,
    firecrawlBaseUrl: String(body.firecrawlBaseUrl || "https://api.firecrawl.dev").trim(),
    llmApiKey: nextLlmKey,
    llmApiBaseUrl: String(body.llmApiBaseUrl || "https://api.deepseek.com/v1").trim(),
    llmModel: String(body.llmModel || "deepseek-chat").trim(),
  };

  const updated = await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: data,
    create: { id: "default", ...data },
  });

  return NextResponse.json({ ok: true, setting: updated });
}
