import type { Metadata } from "next";
import { VcardsClient } from "@/components/VcardsClient";

export const metadata: Metadata = {
  title: "AI 订阅虚拟卡自充专区 - ZovoCard 实测过 OpenAI / Claude / Cursor",
  description:
    "不用买第三方成品号也能 0 封号订阅 ChatGPT Plus、Claude Pro/Max、Cursor Pro，ZovoCard 国际虚拟卡实测过卡矩阵与 16688 美区礼品卡费率对比。",
};

export default function VcardsPage() {
  return <VcardsClient />;
}
