# 查AI价 (chaaijia.com) — 全网 AI 订阅实时比价 · API 中转测速 · 闲置额度跑付终端

> 🌐 **线上体验地址**：[https://chaaijia.com](https://chaaijia.com)  
> ⚡ **严选推荐 API 中转网关**：[https://ttkey.si](https://ttkey.si)（`¥1 = $1` 等额无汇差 · `GPT 0.15x` / `Claude 0.30x` 95%+ 缓存命中）

基于 **Next.js 15 (App Router, SSR) + TypeScript + Tailwind CSS + Prisma (SQLite/PostgreSQL)** 构建的四合一 AI 行情与综合资讯平台：

1. **主流 AI 订阅实时去噪比价 (`/`, `/products/[slug]`)**
   - 自动巡检多发卡网现货库存与报价，内置中位数防钓鱼熔断引擎（自动折叠剔除 `¥1 补差价/教程` 等低于中位价 35% 的异常引流链接），生成 14 天底价曲线。
2. **AI API 中转站实时延迟探活与倍率折算 (`/relays`)**
   - 每 20 分钟自动进行 HTTP 心跳测速（`ms`）与可用率统计，统一按照 `充值汇率 × 模型倍率` 折算真实等价 `$1` 成本。
3. **闲置额度跑付收量看板 (`/paofu`)**
   - 聚合 Claude Max / Gemini Ultra / ChatGPT Pro 闲置额度回收号台实时单价（`¥/刀`）、结算周期与一键合作沟通模板。
4. **24H 全自动 AI 资讯采集与每日 SEO 底价日报 (`/guides`)**
   - 内置 `instrumentation.ts` 后台自治守护任务：每 20 分钟自动巡检卡网与 API 延迟；每 6 小时自动抓取中英文 AI 媒体 RSS、生成当日结构化底价日报，并通过 **IndexNow + Bing** 双通道自动推送搜索引擎收录。

---

## 本地开发启动

```bash
cp .env.example .env
npm install
npx prisma db push
npm run db:seed
npm run dev
```

默认本地访问地址：`http://localhost:3080`

---

## Docker 隔离部署（生产环境推荐）

项目自带资源隔离版 `Dockerfile` 与 `docker-compose.yml`（默认仅监听宿主机回环 `127.0.0.1:13080`，限制 `512MB` 内存与 `0.8 CPU`，不影响同服务器其他业务）：

```bash
NEXT_PUBLIC_SITE_URL="https://chaaijia.com" ADMIN_TOKEN="你的强管理口令" docker compose up -d --build
```

再通过 Caddy 或 Nginx 将域名反向代理至 `127.0.0.1:13080` 即可。
