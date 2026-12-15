import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminConsoleClient } from "@/components/AdminConsoleClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "控制台",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function SecretAdminConsolePage({
  params,
}: {
  params: Promise<{ secret: string }>;
}) {
  const { secret } = await params;
  const expectedSecret = process.env.ADMIN_PATH_SECRET || "local-dev-console";

  // 路径密钥由服务器私有环境变量控制，GitHub 公开源码中不暴露真实路径，猜错直接返回 404
  if (!secret || secret !== expectedSecret) {
    notFound();
  }

  return <AdminConsoleClient />;
}
