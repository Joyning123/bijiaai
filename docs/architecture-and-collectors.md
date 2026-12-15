# 查AI价 (ChaAIJia.com) 技术架构、多平台发卡网采集器与自治 SEO 引擎说明

> 🌐 **线上生产实例**：[https://chaaijia.com](https://chaaijia.com)

本文档面向对 **AI 垂直比价引擎、多异构发卡系统爬虫适配与自动化程序化 SEO (Programmatic SEO)** 感兴趣的开发者，介绍本项目的核心工程设计。

---

## 一、 数据流转与去噪流水线

```text
50+ 异构发卡网 (独角数卡 / 鲸商城PRO / 链动小铺 / 16688 / 猫卡 / JSON目录)
   │
   ▼  每 20 分钟并发采集 (src/lib/collectors/adapters.ts)
标准化商品项 RawScrapedItem { rawTitle, priceCny, inStock, stockCount, targetUrl }
   │
   ▼  黑话归一 + 词典/LLM 双模分类 (src/lib/collectors/classifier.ts)
映射至 12 大标准 AI SKU + 自动提取交付标签 (独享/代充/CDK/反重力/质保风险)
   │
   ▼  中位数 35% 防钓鱼熔断 + 库存优先排序 (src/lib/pricing.ts)
真实有货最低价看板 + 14 天历史底价快照曲线 + 每日自动 SEO 行情日报
```

---

## 二、 核心模块代码索引

- **多平台发卡网采集适配器**：`src/lib/collectors/adapters.ts`
  - `parseDujiaokaHtml`：支持独角数卡、表格型发卡站（内置相邻单元格空格隔离防价格数字粘连）及内嵌 `Schema.org Product` JSON-LD 无损提取；
  - `tryFetchJingShopPro`：原生适配鲸商城 PRO / 猫卡 / 链动系列 SPA 店铺（`/shopApi/Shop/goodsList` 分页库存提取）；
  - `tryFetch16688Shop`：原生适配 16688 系列数字商城（`/shopApi/goods/list` 精确库存状态识别）；
  - `tryFetchPublicCatalogJson` & `parseShopJson`：自动探测前后端分离自助站公开 `/api/catalog` 目录。
- **API 中转实时延迟探活器**：`src/lib/collectors/relay-prober.ts`
  - 真实测量 HTTP 响应耗时（`ms`）、滑动更新历史可用率百分比，并支持探测标准 NewAPI `/api/pricing` 模型家族列表。
- **24/7 自治内容与搜索引擎推送守护进程**：`src/instrumentation.ts` & `src/lib/collectors/auto-operator.ts`
  - Next.js 服务启动时自动挂载后台定时任务，每 6 小时聚合 15 大科技媒体 RSS、生成当日结构化底价日报并推送至 **IndexNow + Bing**。
