/**
 * 认证核心库：JWT 签发/验证、密码哈希、角色鉴权
 * 兼容 Edge (middleware) 和 Node.js (API route) 运行时
 */
import { SignJWT, jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

// ─── 密钥 ───
function getSecret(): Uint8Array {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "vibecode-dev-secret-change-in-production"
  );
}

// ─── Token 载荷 ───
export interface TokenPayload {
  userId: number;
  username: string;
  role: string;
}

// ─── JWT ───

/** 签发 JWT。rememberMe=true 时 7 天过期，否则 1 小时 */
export async function signToken(
  payload: TokenPayload,
  rememberMe = false
): Promise<string> {
  const hours = rememberMe ? 168 : 1; // 7 天 : 1 小时
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(`${hours}h`)
    .sign(getSecret());
}

/** 验证并解码 JWT，失败返回 null */
export async function verifyToken(
  token: string
): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as TokenPayload;
  } catch {
    return null;
  }
}

// ─── 密码 ───

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/** 密码强度校验：至少 8 位，字母/数字/符号至少包含两种 */
export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "密码至少需要 8 个字符";
  }
  let types = 0;
  if (/[a-zA-Z]/.test(password)) types++;
  if (/[0-9]/.test(password)) types++;
  if (/[^a-zA-Z0-9]/.test(password)) types++;
  if (types < 2) {
    return "密码必须包含字母、数字、符号中的至少两种";
  }
  return null;
}

/** 生成随机密码（用于管理员重置） */
export function generateRandomPassword(length = 10): string {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[array[i] % chars.length];
  }
  return result;
}

// ─── Cookie ───

const COOKIE_NAME = "token";

export function setAuthCookie(
  response: NextResponse,
  token: string,
  rememberMe = false
) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: rememberMe ? 60 * 60 * 24 * 7 : 60 * 60, // 7 天 : 1 小时
  });
}

export function clearAuthCookie(response: NextResponse) {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

// ─── 鉴权 ───

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "AuthError";
  }
}

/** 从请求中获取当前用户，未登录返回 null */
export async function getAuthUser(
  request: NextRequest
): Promise<TokenPayload | null> {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/** 校验当前用户是否具有指定角色之一，否则抛 AuthError */
export async function requireRole(
  request: NextRequest,
  ...roles: string[]
): Promise<TokenPayload> {
  const user = await getAuthUser(request);
  if (!user) {
    throw new AuthError("请先登录", 401);
  }
  if (!roles.includes(user.role)) {
    throw new AuthError("权限不足", 403);
  }
  return user;
}
