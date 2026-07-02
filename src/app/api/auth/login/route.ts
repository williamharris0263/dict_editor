import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePassword, signToken, setAuthCookie } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { identifier, password, rememberMe } = body as {
    identifier?: string;
    password?: string;
    rememberMe?: boolean;
  };

  if (!identifier?.trim() || !password) {
    return NextResponse.json(
      { error: "请输入用户名/邮箱和密码" },
      { status: 400 }
    );
  }

  // 支持用户名或邮箱登录
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { username: identifier.trim() },
        { email: identifier.trim() },
      ],
    },
  });

  if (!user) {
    return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "密码错误" }, { status: 401 });
  }

  // 签发 token
  const token = await signToken(
    {
      userId: user.id,
      username: user.username,
      role: user.role,
    },
    rememberMe ?? false
  );

  const response = NextResponse.json({
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
  });

  setAuthCookie(response, token, rememberMe ?? false);
  return response;
}
