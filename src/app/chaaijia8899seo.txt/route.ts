import { NextResponse } from "next/server";

/**
 * IndexNow 搜索引擎所有权公开校验文件 (Bing / Yandex / Naver / ChatGPT Search Index)
 */
export async function GET() {
  return new NextResponse("chaaijia8899seo", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
