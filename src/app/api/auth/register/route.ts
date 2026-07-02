import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signToken, setAuthCookie, validatePasswordStrength } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { username, email, password, confirmPassword } = body as {
    username?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  };

  // 校验
  if (!username?.trim() || !email?.trim() || !password || !confirmPassword) {
    return NextResponse.json({ error: "请填写所有必填字段" }, { status: 400 });
  }

  if (password !== confirmPassword) {
    return NextResponse.json({ error: "两次输入的密码不一致" }, { status: 400 });
  }

  const strengthError = validatePasswordStrength(password);
  if (strengthError) {
    return NextResponse.json({ error: strengthError }, { status: 400 });
  }

  // 检查唯一性
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ username: username.trim() }, { email: email.trim() }],
    },
  });

  if (existing) {
    const field =
      existing.username === username.trim() ? "用户名" : "邮箱";
    return NextResponse.json(
      { error: `${field}已被使用` },
      { status: 409 }
    );
  }

  // 创建用户（默认 EDITOR 角色）
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      username: username.trim(),
      email: email.trim(),
      passwordHash,
      role: "EDITOR",
    },
  });

  // 自动登录
  const token = await signToken({
    userId: user.id,
    username: user.username,
    role: user.role,
  });

  const response = NextResponse.json(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
    { status: 201 }
  );

  setAuthCookie(response, token);
  return response;
}
