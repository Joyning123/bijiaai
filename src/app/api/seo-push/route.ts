import { NextRequest, NextResponse } from "next/server";
import {
  buildDailyBriefingCopy,
  generateDailyPriceReport,
  pushAllUrlsToIndexNow,
  runAutonomousContentAndSeoPipeline,
} from "@/lib/collectors/auto-operator";

function checkAdmin(req: NextRequest): boolean {
  const token = req.headers.get("x-admin-token") || "";
  const expected = process.env.ADMIN_TOKEN || "admin888";
  return token === expected;
}

export async function GET(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }
  const briefing = await buildDailyBriefingCopy();
  return NextResponse.json({ briefing });
}

export async function POST(req: NextRequest) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: "管理口令错误" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const action = body.action || "full_auto_ops";

    if (action === "daily_report_only") {
      const rep = await generateDailyPriceReport();
      const seo = await pushAllUrlsToIndexNow();
      return NextResponse.json({
        ok: true,
        detail: `已自动生成今日行情日报 (/guides/${rep.slug}) 并向搜索引擎推送 ${seo.pushedCount} 个页面！`,
      });
    }

    const res = await runAutonomousContentAndSeoPipeline();
    const briefing = await buildDailyBriefingCopy();
    return NextResponse.json({
      ok: true,
      ...res,
      briefing,
      detail: `全自动运营流水线执行完毕：新抓入 ${res.rssInserted} 篇 AI 资讯，更新今日底价日报 (/guides/${res.dailyReportSlug})，并已向 Bing/IndexNow 自动推送 ${res.seoPushed} 个页面！`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "自动运营任务异常" },
      { status: 500 }
    );
  }
}
