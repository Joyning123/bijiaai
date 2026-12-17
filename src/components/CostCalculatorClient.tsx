"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

const PRESETS = [
  { key: "light", title: "日常办公轻度", desc: "每天问答 20 轮", gpt: 30, claude: 20, seats: 1 },
  { key: "dev", title: "独立开发 · 推荐", desc: "Claude Code / Codex", gpt: 120, claude: 80, seats: 1 },
  { key: "heavy", title: "重度 Agent 玩家", desc: "长上下文高频任务", gpt: 320, claude: 240, seats: 1 },
  { key: "team", title: "5人研发团队", desc: "多人共享 API 池", gpt: 480, claude: 350, seats: 5 },
] as const;

export function CostCalculatorClient({
  ttkeyId,
  gptEff,
  claudeEff,
  plusLow,
  claudeProLow,
  claudeMaxLow,
}: {
  ttkeyId: string | null;
  gptEff: number;
  claudeEff: number;
  plusLow: number;
  claudeProLow: number;
  claudeMaxLow: number;
}) {
  const [preset, setPreset] = useState<string>("dev");
  const [gptUsd, setGptUsd] = useState(120);
  const [claudeUsd, setClaudeUsd] = useState(80);
  const [seats, setSeats] = useState(1);

  const official = Math.round((gptUsd + claudeUsd) * 7.25);
  const claudePerSeat = claudeUsd === 0 ? 0 : claudeUsd / seats <= 45 ? claudeProLow : claudeMaxLow;
  const gptPerSeat = gptUsd === 0 ? 0 : plusLow;
  const subCost = Math.round(seats * (claudePerSeat + gptPerSeat));
  const ttkeyCost = Math.max(1, Math.round(gptUsd * gptEff + claudeUsd * claudeEff));

  const saveVsOfficial = Math.max(0, official - ttkeyCost);
  const savePct = official > 0 ? ((saveVsOfficial / official) * 100).toFixed(1) : "0.0";
  const maxV = Math.max(official, subCost, ttkeyCost, 100);
  const ttkeyHref = ttkeyId ? `/go/relay/${ttkeyId}?from=calculator` : "https://ttkey.si";

  return (
    <div className="mx-auto max-w-[1280px] px-3 sm:px-5 py-4 sm:py-6">
      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-4 sm:gap-5">
        {/* Left Controls */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-4">
          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-950">
              AI 订阅与 API 成本对比计算器
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              算清「官号直充 vs 16688 担保月卡 vs TTKey API 按量」真实月账单
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => {
                  setPreset(p.key);
                  setGptUsd(p.gpt);
                  setClaudeUsd(p.claude);
                  setSeats(p.seats);
                }}
                className={`rounded-xl border p-2.5 text-left transition ${
                  preset === p.key
                    ? "border-blue-600 bg-blue-50/70 ring-1 ring-blue-600"
                    : "border-slate-200 bg-slate-50 hover:border-blue-400"
                }`}
              >
                <div className="text-xs font-bold text-slate-950">{p.title}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{p.desc}</div>
              </button>
            ))}
          </div>

          <div className="space-y-3.5 pt-1">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span>GPT-6.2 / 6.3 月消耗（官方美元）</span>
                <span className="font-mono text-blue-700">${gptUsd} / 月</span>
              </div>
              <input
                type="range"
                min={0}
                max={600}
                step={10}
                value={gptUsd}
                onChange={(e) => {
                  setPreset("custom");
                  setGptUsd(Number(e.target.value));
                }}
                className="w-full accent-blue-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span>Claude 5.5 月消耗（官方美元）</span>
                <span className="font-mono text-orange-700">${claudeUsd} / 月</span>
              </div>
              <input
                type="range"
                min={0}
                max={600}
                step={10}
                value={claudeUsd}
                onChange={(e) => {
                  setPreset("custom");
                  setClaudeUsd(Number(e.target.value));
                }}
                className="w-full accent-orange-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span>使用人数（影响月卡份数）</span>
                <span className="font-mono text-slate-900">{seats} 人</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={seats}
                onChange={(e) => {
                  setPreset("custom");
                  setSeats(Number(e.target.value));
                }}
                className="w-full accent-slate-900"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11.5px] leading-relaxed text-slate-600">
            <strong>实时口径：</strong>官方按 <code className="font-mono">$1 = ¥7.25</code>；担保月卡取本站当前最低现货（Plus ¥{plusLow.toFixed(0)} / Claude ¥{claudeProLow.toFixed(0)}~¥{claudeMaxLow.toFixed(0)}）；
            <strong>TTKey API</strong> 按 GPT <code className="font-mono">{gptEff}x</code> / Claude <code className="font-mono">{claudeEff}x</code>（1元=1刀）。
          </div>
        </div>

        {/* Right ROI Results */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-2xs flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-950">实时月度成本对比报告</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {seats} 人月消耗 ${gptUsd + claudeUsd} 官方额度：走 TTKey API 比买成品月卡再省{" "}
                  <strong className="text-emerald-600 tnum">¥{Math.max(0, subCost - ttkeyCost).toLocaleString()}/月</strong>
                </p>
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700 tnum">
                一年可省 ¥{(saveVsOfficial * 12).toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-2.5">
                <div>
                  <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                    方案 A · 官号自充
                  </span>
                  <div className="mt-2.5 text-2xl font-extrabold text-slate-700 tnum">
                    ¥{official.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">官方原价 · 保留原号防封</div>
                </div>
                <Link
                  href="/vcards"
                  className="rounded-lg border border-slate-200 bg-white py-1.5 text-center text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  ZovoCard 官号自充
                </Link>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-2.5">
                <div>
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                    方案 B · 16688 月卡
                  </span>
                  <div className="mt-2.5 text-2xl font-extrabold text-slate-950 tnum">
                    ¥{subCost.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">担保店现货月卡/成品号</div>
                </div>
                <Link
                  href="/"
                  className="rounded-lg border border-slate-200 bg-white py-1.5 text-center text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  查看担保店底价
                </Link>
              </div>

              <div className="rounded-xl border-2 border-blue-700 bg-gradient-to-b from-blue-50/70 to-white p-4 shadow-sm flex flex-col justify-between gap-2.5">
                <div>
                  <span className="rounded-full border border-blue-200 bg-blue-100/80 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                    方案 C · TTKey API（最优）
                  </span>
                  <div className="mt-2.5 text-2xl font-extrabold text-blue-700 tnum">
                    ¥{ttkeyCost.toLocaleString()}
                  </div>
                  <div className="text-[11px] font-bold text-emerald-600 mt-0.5">
                    较官方立省 {savePct}%
                  </div>
                </div>
                <a
                  href={ttkeyHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-700 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                >
                  直达 TTKey 测速 <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {/* Horizontal Bar Chart */}
            <div className="space-y-3 pt-2">
              {[
                { label: "官方直充 / 官 API", val: official, color: "bg-slate-400" },
                { label: "16688 担保月卡", val: subCost, color: "bg-amber-500" },
                { label: "TTKey 企业 API", val: ttkeyCost, color: "bg-blue-700" },
              ].map((b) => (
                <div key={b.label} className="grid grid-cols-[110px_1fr_72px] sm:grid-cols-[136px_1fr_84px] items-center gap-2.5 text-xs">
                  <span className="font-semibold text-slate-600 truncate">{b.label}</span>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${b.color}`}
                      style={{ width: `${Math.max(4, (b.val / maxV) * 100).toFixed(1)}%` }}
                    />
                  </div>
                  <strong className="text-right font-extrabold text-slate-900 tnum">
                    ¥{b.val.toLocaleString()}
                  </strong>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span>高频开发用 API 按量计费不封号；日常网页版推荐 ZovoCard 绑官号自充</span>
            <Link href="/relays" className="font-bold text-blue-700 hover:underline">
              查看全部 16 家 API 中转实测榜 →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
