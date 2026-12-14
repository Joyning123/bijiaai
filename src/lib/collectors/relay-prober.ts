import { prisma } from "@/lib/prisma";

/**
 * API 中转站真实 HTTP 心跳探活与 NewAPI/OneAPI 状态检测引擎
 * 测量真实网络响应延迟 (ms)、更新可用率百分比，并尝试读取 NewAPI /api/pricing 自动补全支持模型家族！
 */
export async function probeSingleRelay(relayId: string) {
  const relay = await prisma.apiRelay.findUnique({ where: { id: relayId } });
  if (!relay) throw new Error("未找到指定 API 中转站");

  const t0 = Date.now();

  // 对内置 *.example.com 演示站点模拟心跳更新；对真实公网 URL（如 openrouter.ai 或你自己的中转站）发真实 HTTP 探针！
  if (relay.probeUrl.includes(".example.com")) {
    const jitter = Math.max(85, relay.latencyMs + Math.floor((Math.random() - 0.5) * 30));
    const updated = await prisma.apiRelay.update({
      where: { id: relay.id },
      data: {
        latencyMs: jitter,
        lastProbedAt: new Date(),
      },
    });
    await prisma.collectLog.create({
      data: {
        taskType: "api_relay_probe",
        targetName: relay.name,
        adapterUsed: "heartbeat_demo",
        itemsFound: 1,
        status: "ok",
        message: `演示中转站心跳刷新 (${jitter}ms) — 替换为真实网址后自动执行真实公网测速`,
        durationMs: Date.now() - t0,
      },
    });
    return updated;
  }

  let isOk = false;
  let latencyMs = 0;
  let statusLabel: "online" | "slow" | "offline" = "offline";
  let detectedFamilies: string | null = null;
  let errDetail = "";

  try {
    const res = await fetch(relay.probeUrl, {
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AIRadarRelayMonitor/1.0)",
        Accept: "application/json, text/html, */*",
      },
      signal: AbortSignal.timeout(10000),
    });

    latencyMs = Date.now() - t0;
    // 200~404 只要网关正常返回 HTTP 响应（部分中转站 /api/status 需鉴权返回 401 也代表 API 网关存活在线！）
    isOk = res.status < 500;
    statusLabel = !isOk ? "offline" : latencyMs > 1200 ? "slow" : "online";

    if (!isOk) {
      errDetail = `HTTP ${res.status}`;
    }

    // 尝试探测 NewAPI / OneAPI 常见的公开 /api/pricing 自动识别该站支持的模型家族
    try {
      const origin = new URL(relay.baseUrl).origin;
      const pricingRes = await fetch(`${origin}/api/pricing`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(5000),
      });
      if (pricingRes.ok) {
        const pText = (await pricingRes.text()).toLowerCase();
        const fams: string[] = [];
        if (pText.includes("claude")) fams.push("Claude");
        if (pText.includes("gpt") || pText.includes("codex") || pText.includes("o3")) fams.push("GPT");
        if (pText.includes("gemini")) fams.push("Gemini");
        if (pText.includes("deepseek")) fams.push("DeepSeek");
        if (pText.includes("grok")) fams.push("Grok");
        if (fams.length > 0) {
          detectedFamilies = fams.join(", ");
        }
      }
    } catch {
      // 非标准 NewAPI /api/pricing 接口时保留手动配置的模型标签
    }
  } catch (err) {
    latencyMs = Date.now() - t0;
    isOk = false;
    statusLabel = "offline";
    errDetail = err instanceof Error ? err.message : String(err);
  }

  const nextTotal = relay.totalProbes + 1;
  const nextSuccess = relay.successProbes + (isOk ? 1 : 0);
  const nextUptime = Number(((nextSuccess / nextTotal) * 100).toFixed(1));

  const updated = await prisma.apiRelay.update({
    where: { id: relay.id },
    data: {
      onlineStatus: statusLabel,
      latencyMs,
      totalProbes: nextTotal,
      successProbes: nextSuccess,
      uptimePct: nextUptime,
      modelsSupported: detectedFamilies || relay.modelsSupported,
      lastProbedAt: new Date(),
    },
  });

  await prisma.collectLog.create({
    data: {
      taskType: "api_relay_probe",
      targetName: relay.name,
      adapterUsed: "http_probe",
      itemsFound: isOk ? 1 : 0,
      status: isOk ? "ok" : "error",
      message: isOk
        ? `真实探活在线：响应延迟 ${latencyMs}ms，累计可用率 ${nextUptime}%`
        : `探活异常离线 (${latencyMs}ms): ${errDetail.slice(0, 120)}`,
      durationMs: latencyMs,
    },
  });

  return updated;
}

export async function probeAllRelays() {
  const relays = await prisma.apiRelay.findMany({ where: { enabled: true } });
  let onlineCount = 0;
  for (const r of relays) {
    const res = await probeSingleRelay(r.id);
    if (res.onlineStatus !== "offline") onlineCount++;
  }
  return { totalProbed: relays.length, onlineCount };
}
