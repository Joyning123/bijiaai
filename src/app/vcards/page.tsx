import type { Metadata } from "next";
import { VcardsClient } from "@/components/VcardsClient";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");

export const metadata: Metadata = {
  title: "AI 订阅虚拟卡自充专区 - ZovoCard 实测过 OpenAI / Claude / Cursor",
  description:
    "不用买第三方成品号也能 0 封号订阅 ChatGPT Plus、Claude Pro/Max、Cursor Pro，ZovoCard 国际虚拟卡实测过卡矩阵与 16688 美区礼品卡费率对比。",
  alternates: { canonical: "/vcards" },
};

export default function VcardsPage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "首页", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "虚拟卡自充专区", item: `${SITE_URL}/vcards` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "ZovoCard 虚拟卡支持绑定哪些海外 AI 订阅平台？",
          acceptedAnswer: {
            "@type": "Answer",
            text: "经查AI价实测，ZovoCard 国际虚拟卡支持 OpenAI ChatGPT Plus/Pro、Anthropic Claude Pro/Max、Cursor Pro、Midjourney 与 Google Cloud / Gemini 官号直充，注册使用邀请码 FM2RZZUF 即可快速开卡。",
          },
        },
        {
          "@type": "Question",
          name: "ZovoCard 虚拟卡自充和 16688 买美区 Apple 礼品卡哪个更好？",
          acceptedAnswer: {
            "@type": "Answer",
            text: "如果主要订阅网页端 ChatGPT / Cursor / OpenAI API 绑卡，ZovoCard 虚拟卡通用性更强、即充即用；如果仅在 iPhone App Store 内购 ChatGPT 或 Claude，可配合美区 Apple 礼品卡使用。",
          },
        },
      ],
    },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <VcardsClient />
    </>
  );
}
