import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cachedQuery } from "@/lib/cache";

export const dynamic = "force-dynamic";

function safeDomain(url: string): string {
  try {
    const u = new URL(url);
    return `${u.hostname}${u.pathname === "/" ? "" : u.pathname.slice(0, 26)}`;
  } catch {
    return (url || "未填写").slice(0, 36);
  }
}

export async function GET() {
  const items = await cachedQuery("submissions:public:v1", 60_000, async () => {
    const rows = await prisma.submission.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
        subType: true,
        shopName: true,
        shopUrl: true,
        templateType: true,
        status: true,
        createdAt: true,
      },
    });
    return rows.map((r) => ({
      id: r.id,
      subType: r.subType,
      shopName: r.shopName,
      shopDomain: safeDomain(r.shopUrl),
      templateType: r.templateType,
      status: r.status,
      createdDate: new Date(r.createdAt).toISOString().slice(0, 10),
    }));
  });
  return NextResponse.json({ items });
}
