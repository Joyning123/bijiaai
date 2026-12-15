#!/bin/sh
set -e

if [ ! -f "/app/data/.db_initialized_v2" ]; then
  echo "🔒 [AIRadar 隔离容器] 首次启动或升级，正在检查并同步数据库结构..."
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
  fi
  touch /app/data/.db_initialized_v2
else
  echo "⚡ [AIRadar 隔离容器] 检测到持久化数据库已就绪，秒级极速拉起服务..."
fi

echo "🚀 启动 AI 价格雷达 Web 服务 (容器内端口 3000)..."
exec npm run start
