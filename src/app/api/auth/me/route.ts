import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const payload = await getAuthUser(request);
  if (!payload) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  // 从数据库获取最新用户信息（角色可能被管理员修改）
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, username: true, email: true, role: true },
  });

  if (!user) {
    return NextResponse.json({ error: "用户不存在" }, { status: 404 });
  }

  return NextResponse.json(user);
}
