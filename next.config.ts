import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ระบบนี้อ่าน session/ภาษา จาก cookie แทบทุกหน้า จึงใช้การเรนเดอร์แบบ dynamic ตามปกติ
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: { bodySizeLimit: "60mb" },
  },
  serverExternalPackages: ["exceljs"],
};

export default nextConfig;
