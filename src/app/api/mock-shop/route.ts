import { NextResponse } from "next/server";

/**
 * 内置的“真实独角数卡 HTML 模拟靶场” (/api/mock-shop)
 * 方便你在后台 /admin 点击「试采集真实网页」时，立刻测试 Cheerio 爬虫提取 HTML + 自动归类 + 过滤 ¥1 钓鱼单的完整链路！
 */
export async function GET() {
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="utf-8" /><title>演示源头卡网 - Powered by 独角数卡</title></head>
<body>
  <div class="shop-list">
    <div class="goods-card">
      <a href="/buy/801" class="goods-title">Gemini Pro 3个月独享成品号 | 包Antigravity反重力带RT | 自动秒发</a>
      <span class="price">¥74.50</span>
      <span class="stock">库存(18)</span>
    </div>
    <div class="goods-card">
      <a href="/buy/802" class="goods-title">Claude Max 5x ($100档) 美区原生家宽独享月卡</a>
      <span class="price">¥558.00</span>
      <span class="stock">库存(5)</span>
    </div>
    <div class="goods-card">
      <a href="/buy/803" class="goods-title">ChatGPT Plus 个人老号 iOS 正规礼品卡密自助秒充</a>
      <span class="price">¥126.00</span>
      <span class="stock">库存(32)</span>
    </div>
    <div class="goods-card">
      <a href="/buy/804" class="goods-title">【勿直接拍】Gemini Pro 售后补差价 / 新手教程专拍链接</a>
      <span class="price">¥1.00</span>
      <span class="stock">库存(999)</span>
    </div>
    <div class="goods-card">
      <a href="/buy/805" class="goods-title">Cursor Pro 500 Fast 正式独享月卡（特价批次）</a>
      <span class="price">¥105.00</span>
      <span class="stock">库存(0) 缺货</span>
    </div>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
