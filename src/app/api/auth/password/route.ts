import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getAuthUser,
  comparePassword,
  hashPassword,
  validatePasswordStrength,
} from "@/lib/auth";

/** 用户自助修改密码 */
export async function PATCH(request: NextRequest) {
  const payload = await getAuthUser(request);
  if (!payload) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const body = await request.json();
  const { currentPassword, newPassword } = body as {
    currentPassword?: string;
    newPassword?: string;
  };

  if (!currentPassword || !newPassword) {
    return NextResponse.json(
      { error: "请填写当前密码和新密码" },
      { status: 400 }
    );
  }

  // 校验新密码强度
  const strengthError = validatePasswordStrength(newPassword);
  if (strengthError) {
    return NextResponse.json({ error: strengthError }, { status: 400 });
  }

  // 获取用户并检查当前密码
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
  });

  if (!user) {
    return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  }

  const valid = await comparePassword(currentPassword, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "当前密码错误" }, { status: 401 });
  }

  // 更新密码
  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: payload.userId },
    data: { passwordHash },
  });

  return NextResponse.json({ success: true });
}
