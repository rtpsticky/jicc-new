import { NextResponse, type NextRequest } from "next/server";

// ตรวจเบื้องต้นแบบ optimistic: ไม่มี cookie session → ส่งไปหน้าเข้าสู่ระบบ
// (การตรวจสิทธิ์จริงทำในหน้า/Server Action ด้วย requireRole/assertRole)
export function proxy(req: NextRequest) {
  if (!req.cookies.get("jicc_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/me/:path*", "/submit/:path*"],
};
