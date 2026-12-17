import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidateCache } from "@/lib/cache";
import { isAdminRequest } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^\u4e00-\u9fa5a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const rnd = Math.random().toString(36).slice(2, 7);
  return `${base || "ai-guide"}-${rnd}`;
}

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const category = (req.nextUrl.searchParams.get("category") || "").trim();

  const where: Record<string, unknown> = {};
  if (category && category !== "all") where.category = category;
  if (q) {
    where.OR = [{ title: { contains: q } }, { summary: { contains: q } }, { slug: { contains: q } }];
  }

  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      take: 80,
      select: {
        id: true,
        slug: true,
        title: true,
        category: true,
        summary: true,
        contentMd: true,
        relatedProductId: true,
        sourceUrl: true,
        publishedAt: true,
      },
    }),
    prisma.article.count({ where }),
  ]);

  return NextResponse.json({ articles, total });
}

async function pingIndexNow(slug: string) {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");
  await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      host: new URL(siteUrl).hostname,
      key: "chaaijia8899seo",
      keyLocation: `${siteUrl}/chaaijia8899seo.txt`,
      urlList: [`${siteUrl}/guides/${slug}`, `${siteUrl}/guides`],
    }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }
  const body = await req.json();
  const title = String(body.title || "").trim();
  const contentMd = String(body.contentMd || "").trim();
  if (!title || !contentMd) {
    return NextResponse.json({ error: "标题和正文不能为空" }, { status: 400 });
  }
  const slug = String(body.slug || "").trim() || slugifyTitle(title);
  const created = await prisma.article.create({
    data: {
      slug,
      title: title.slice(0, 120),
      category: String(body.category || "选购避坑指南").trim(),
      summary: String(body.summary || contentMd.slice(0, 140)).trim().slice(0, 260),
      contentMd,
      relatedProductId: body.relatedProductId || null,
      sourceUrl: body.sourceUrl ? String(body.sourceUrl).trim() : null,
      publishedAt: new Date(),
    },
  });
  invalidateCache();
  if (body.pushSeo !== false) {
    pingIndexNow(created.slug).catch(() => null);
  }
  return NextResponse.json({ ok: true, article: created });
}

export async function PUT(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }
  const body = await req.json();
  if (!body.id) {
    return NextResponse.json({ error: "缺少文章 ID" }, { status: 400 });
  }
  const updated = await prisma.article.update({
    where: { id: String(body.id) },
    data: {
      title: String(body.title || "").trim().slice(0, 120),
      category: String(body.category || "选购避坑指南").trim(),
      summary: String(body.summary || "").trim().slice(0, 260),
      contentMd: String(body.contentMd || ""),
      relatedProductId: body.relatedProductId || null,
    },
  });
  invalidateCache();
  if (body.pushSeo) {
    pingIndexNow(updated.slug).catch(() => null);
  }
  return NextResponse.json({ ok: true, article: updated });
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "缺少文章 ID" }, { status: 400 });
  }
  await prisma.article.delete({ where: { id } });
  invalidateCache();
  return NextResponse.json({ ok: true });
}
