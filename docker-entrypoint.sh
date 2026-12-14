#!/bin/sh
set -e

echo "🔒 [AIRadar 隔离容器] 正在检查并同步数据库结构..."
npx prisma db push --skip-generate

PRODUCT_COUNT=$(node -e '
const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
p.product.count().then(c => { console.log(c); process.exit(0); }).catch(() => { console.log(0); process.exit(0); });
')

if [ "$PRODUCT_COUNT" = "0" ]; then
  echo "🌱 检测到全新空库，正在写入初始 SKU、API 中转站、跑付台与配置..."
  npx tsx prisma/seed.ts
else
  echo "✅ 检测到已有 $PRODUCT_COUNT 个标准商品数据，保留站长配置。"
  RELAY_COUNT=$(node -e '
const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
p.apiRelay.count().then(c => { console.log(c); process.exit(0); }).catch(() => { console.log(0); process.exit(0); });
')
  if [ "$RELAY_COUNT" = "0" ]; then
    echo "⚡ 检测到升级新增 API 中转站表为空，自动补充默认中转站演示数据（不影响已有数据）..."
    node -e '
const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
p.apiRelay.createMany({
  data: [
    { name: "极光官转 API (Claude Code 满血专线)", baseUrl: "https://aurora-api.example.com", probeUrl: "https://aurora-api.example.com/api/status", rechargeRateCny: 2.1, claudeRatio: 1.0, gptRatio: 1.0, geminiRatio: 1.0, modelsSupported: "Claude, GPT, Gemini, DeepSeek", channelSource: "Anthropic 官转直连 / 零掺假保证", freeCreditNote: "注册送 $0.5 测速金", affInviteParam: "aff=airadar", contact: "TG: @aurora_api_support", isFeatured: true, onlineStatus: "online", latencyMs: 128, uptimePct: 99.8 },
    { name: "星流 NewAPI 开发者网关", baseUrl: "https://starflow-api.example.com", probeUrl: "https://starflow-api.example.com/api/status", rechargeRateCny: 1.5, claudeRatio: 1.0, gptRatio: 0.8, geminiRatio: 0.7, modelsSupported: "Claude, GPT, Gemini, DeepSeek, Grok", channelSource: "企业高并发混池 (分组自选官转/特惠)", freeCreditNote: "签到每日领额度", affInviteParam: "aff=radar88", contact: "QQ群: 718293012", isFeatured: false, onlineStatus: "online", latencyMs: 165, uptimePct: 99.4 },
    { name: "云算力 AWS Bedrock 企业通道", baseUrl: "https://cloudbed-api.example.com", probeUrl: "https://cloudbed-api.example.com/api/status", rechargeRateCny: 2.8, claudeRatio: 1.0, gptRatio: 1.0, geminiRatio: 1.0, modelsSupported: "Claude, GPT, Gemini", channelSource: "AWS Bedrock + Azure OpenAI 企业合规线", freeCreditNote: "支持对公发票与高并发定制", affInviteParam: "ref=airadar", contact: "微信: cloudbed_vip", isFeatured: false, onlineStatus: "online", latencyMs: 112, uptimePct: 99.9 },
    { name: "灵犀特惠 Coding 流量池", baseUrl: "https://lingxi-relay.example.com", probeUrl: "https://lingxi-relay.example.com/api/status", rechargeRateCny: 1.1, claudeRatio: 1.2, gptRatio: 1.0, geminiRatio: 0.5, modelsSupported: "Claude, GPT, Gemini, DeepSeek", channelSource: "号池聚合分流 (适合 Cursor / RooCode 日常刷量)", freeCreditNote: "注册送 $1 体验金", contact: "TG群: @lingxi_api", isFeatured: false, onlineStatus: "slow", latencyMs: 640, uptimePct: 96.5 },
    { name: "OpenRouter 全球官方聚合基准", baseUrl: "https://openrouter.ai", probeUrl: "https://openrouter.ai/api/v1/models", rechargeRateCny: 7.3, claudeRatio: 1.0, gptRatio: 1.0, geminiRatio: 1.0, modelsSupported: "Claude, GPT, Gemini, DeepSeek, Grok", channelSource: "海外官方原价基准 (+5%充值手续费)", freeCreditNote: "含部分 :free 免费限流模型", contact: "官方 Discord", isFeatured: false, onlineStatus: "online", latencyMs: 195, uptimePct: 99.9 }
  ]
}).then(() => process.exit(0));
'
  fi
fi

echo "🚀 启动 AI 价格雷达 Web 服务 (容器内端口 3000)..."
exec npm run start
