#!/bin/sh
set -e

if [ ! -f "/app/data/.db_initialized_v2" ]; then
  echo "🔒 [AIRadar 隔离容器] 首次启动或升级，正在检查并同步数据库结构..."
  ./node_modules/.bin/prisma db push --skip-generate

  PRODUCT_COUNT=$(node -e '
const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
p.product.count().then(c => { console.log(c); process.exit(0); }).catch(() => { console.log(0); process.exit(0); });
')

  if [ "$PRODUCT_COUNT" = "0" ]; then
    echo "🌱 检测到全新空库，正在写入初始数据..."
    ./node_modules/.bin/tsx prisma/seed.ts
  else
    echo "✅ 检测到已有 $PRODUCT_COUNT 个标准商品数据，保留站长配置。"
  fi
  touch /app/data/.db_initialized_v2
else
  echo "⚡ [AIRadar 隔离容器] 检测到持久化数据库已就绪，极速拉起服务..."
fi

echo "🚀 启动 AI 价格雷达 Web 服务 (非 root, 端口 3000)..."
exec ./node_modules/.bin/next start -H 0.0.0.0 -p 3000
