import { NextRequest, NextResponse } from "next/server";
import {
  collectAndSaveSource,
  dryRunCollectUrl,
  runScheduledFullCollection,
} from "@/lib/collectors";
import { collectAiRssNews } from "@/lib/collectors/rss";
import { probeAllRelays, probeSingleRelay } from "@/lib/collectors/relay-prober";
import { prisma } from "@/lib/prisma";

function checkAdmin(req: NextRequest): boolean {
  const token = req.headers.get("x-admin-token") || "";
  const expected = process.env.ADMIN_TOKEN || "admin888";
  return token === expected;
}

export async function GET(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const logs = await prisma.collectLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 25,
  });
  return NextResponse.json({ logs });
}

export async function POST(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json(
      { error: "管理口令错误，请在顶部输入正确的 ADMIN_TOKEN" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const { mode, scrapeUrl, adapterType, scrapeConfig, sourceId, relayId, rssUrl } = body as {
      mode: "dry_run" | "single" | "all" | "rss" | "relays" | "relay_single";
      scrapeUrl?: string;
      adapterType?: string;
      scrapeConfig?: string;
      sourceId?: string;
      relayId?: string;
      rssUrl?: string;
    };

    if (mode === "dry_run") {
      if (!scrapeUrl) {
        return NextResponse.json({ error: "请输入要试采集的店铺 URL" }, { status: 400 });
      }
      const res = await dryRunCollectUrl(scrapeUrl, adapterType || "auto", scrapeConfig);
      return NextResponse.json(res);
    }

    if (mode === "single" && sourceId) {
      const res = await collectAndSaveSource(sourceId);
      return NextResponse.json({ ok: true, ...res });
    }

    if (mode === "all") {
      const res = await runScheduledFullCollection();
      return NextResponse.json({ ok: true, ...res });
    }

    if (mode === "rss") {
      const res = await collectAiRssNews(rssUrl ? rssUrl.trim() : undefined);
      return NextResponse.json({ ok: true, ...res });
    }

    if (mode === "relays") {
      const res = await probeAllRelays();
      return NextResponse.json({ ok: true, ...res });
    }

    if (mode === "relay_single" && relayId) {
      const relay = await probeSingleRelay(relayId);
      return NextResponse.json({ ok: true, relay });
    }

    return NextResponse.json({ error: "未知采集模式" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "采集执行异常" },
      { status: 500 }
    );
  }
}
