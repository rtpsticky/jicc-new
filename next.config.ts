import type { NextConfig } from "next";

// path ที่ deploy (เปลี่ยนได้ด้วย env BASE_PATH ตอน build; ใส่ "" เพื่อรันที่ root)
const basePath = process.env.BASE_PATH ?? "/jicc-meeting";

const nextConfig: NextConfig = {
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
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
