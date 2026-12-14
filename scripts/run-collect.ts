import { prisma } from "../src/lib/prisma";
import { collectAndSaveSource } from "../src/lib/collectors";

async function runAll() {
  const sources = await prisma.source.findMany({ where: { enabled: true } });
  console.log(`🚀 开始定时轮询采集，共 ${sources.length} 家启用渠道...`);

  for (const src of sources) {
    try {
      const res = await collectAndSaveSource(src.id);
      console.log(
        `  ✅ [${src.name}] 同步完成：更新 ${res.updatedCount} 条报价${
          res.simulated ? " (内置演示源)" : ""
        }`
      );
      // 温和采集：不同站点间间隔 1.5 秒
      await new Promise((r) => setTimeout(r, 1500));
    } catch (e) {
      console.error(`  ⚠️ [${src.name}] 采集失败（已保留旧快照）：`, e);
    }
  }

  console.log("🎉 全量采集轮询结束！");
}

runAll()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
