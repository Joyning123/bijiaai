/**
 * Next.js 24/7 全自动无人值守运营守护引擎 (Instrumentation)
 * 1. 高频行情流（默认每 20 分钟）：全自动抓取所有发卡网最新价格与库存 + 全自动 HTTP 探活所有 API 中转站延迟；
 * 2. 内容与 SEO 增长流（每 6 小时）：全自动拉取中文科技媒体与海外官方 AI 资讯 RSS -> 自动生成/刷新《今日全网 AI 底价日报》原创数据文章 -> 自动通过 IndexNow 推送全站新 URL 至 Bing / ChatGPT Search 收录！
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const globalRef = globalThis as unknown as {
      __airadarTimerStarted?: boolean;
      __airadarTickRunning?: boolean;
    };
    if (globalRef.__airadarTimerStarted) return;
    globalRef.__airadarTimerStarted = true;

    let lastPriceRunAt = Date.now();
    let lastSeoOpsRunAt = Date.now();

    setInterval(async () => {
      if (globalRef.__airadarTickRunning) return;
      globalRef.__airadarTickRunning = true;
      try {
        const { prisma } = await import("@/lib/prisma");
        const setting = await prisma.siteSetting.findUnique({ where: { id: "default" } });
        if (!setting || !setting.autoCollectEnabled) return;

        // 1. 每 N 分钟（默认 20 分钟）自动抓发卡网底价 + 探活 API 中转站
        const priceIntervalMs = Math.max(5, setting.autoCollectMinutes) * 60 * 1000;
        if (Date.now() - lastPriceRunAt >= priceIntervalMs) {
          lastPriceRunAt = Date.now();
          const { runScheduledFullCollection } = await import("@/lib/collectors");
          const { probeAllRelays } = await import("@/lib/collectors/relay-prober");
          const { syncRealPaofuBoards } = await import("@/lib/collectors/paofu");
          await runScheduledFullCollection();
          await probeAllRelays();
          await syncRealPaofuBoards();
        }

        // 2. 每 6 小时全自动更新中文 AI 资讯 + 生成今日底价日报 + 主动推送搜索引擎收录
        const seoOpsIntervalMs = 6 * 60 * 60 * 1000;
        if (Date.now() - lastSeoOpsRunAt >= seoOpsIntervalMs) {
          lastSeoOpsRunAt = Date.now();
          const { runAutonomousContentAndSeoPipeline } = await import(
            "@/lib/collectors/auto-operator"
          );
          await runAutonomousContentAndSeoPipeline();
        }
      } catch {
        // 后台容错，绝不中断主站访问
      } finally {
        globalRef.__airadarTickRunning = false;
      }
    }, 60 * 1000);
  }
}
