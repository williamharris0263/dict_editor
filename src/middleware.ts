/**
 * 全局鉴权中间件
 * - 放行静态资源和认证相关路由
 * - API 路由无 token 返回 401 JSON
 * - 页面路由无 token 重定向到登录页
 */
import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";

// 无需认证的路径前缀
const PUBLIC_PREFIXES = [
  "/login",
  "/register",
  "/api/auth/",
  "/_next",
  "/favicon.ico",
];

function isPublic(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

function isApiRoute(pathname: string): boolean {
  return pathname.startsWith("/api/");
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 放行公开路由
  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  // 检查 token
  const token = request.cookies.get("token")?.value;
  const payload = token ? await verifyToken(token) : null;

  if (!payload) {
    if (isApiRoute(pathname)) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }
    // 页面路由：重定向到登录页，登录后回跳
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
