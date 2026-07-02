import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, AuthError, hashPassword } from "@/lib/auth";

/** 权限检查 */
async function checkAdmin(request: NextRequest) {
  try {
    await requireRole(request, "ADMIN");
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
  return null;
}

/** 获取所有用户列表 */
export async function GET(request: NextRequest) {
  const permError = await checkAdmin(request);
  if (permError) return permError;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      createdAt: true,
    },
    orderBy: { id: "asc" },
  });

  return NextResponse.json(users);
}

/** 管理员创建用户 */
export async function POST(request: NextRequest) {
  const permError = await checkAdmin(request);
  if (permError) return permError;

  const body = await request.json();
  const { username, email, password, role } = body as {
    username?: string;
    email?: string;
    password?: string;
    role?: string;
  };

  if (!username?.trim() || !email?.trim() || !password) {
    return NextResponse.json({ error: "请填写所有必填字段" }, { status: 400 });
  }

  if (!["EDITOR", "SENIOR_EDITOR", "ADMIN"].includes(role ?? "")) {
    return NextResponse.json({ error: "无效的角色" }, { status: 400 });
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ username: username.trim() }, { email: email.trim() }],
    },
  });

  if (existing) {
    return NextResponse.json(
      { error: "用户名或邮箱已被使用" },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      username: username.trim(),
      email: email.trim(),
      passwordHash,
      role: role as "EDITOR" | "SENIOR_EDITOR" | "ADMIN",
    },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  return NextResponse.json(user, { status: 201 });
}
