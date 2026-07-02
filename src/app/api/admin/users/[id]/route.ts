import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, AuthError, getAuthUser } from "@/lib/auth";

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

/** 修改用户信息（角色等） */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const permError = await checkAdmin(request);
  if (permError) return permError;

  const id = parseInt(params.id);
  const body = await request.json();
  const { username, email, role } = body as {
    username?: string;
    email?: string;
    role?: string;
  };

  if (role && !["EDITOR", "SENIOR_EDITOR", "ADMIN"].includes(role)) {
    return NextResponse.json({ error: "无效的角色" }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id },
    data: {
      ...(username ? { username } : {}),
      ...(email ? { email } : {}),
      ...(role ? { role: role as "EDITOR" | "SENIOR_EDITOR" | "ADMIN" } : {}),
    },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  return NextResponse.json(user);
}

/** 删除用户 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const permError = await checkAdmin(request);
  if (permError) return permError;

  const id = parseInt(params.id);

  // 禁止删除自己
  const currentUser = await getAuthUser(request);
  if (currentUser && currentUser.userId === id) {
    return NextResponse.json({ error: "不能删除自己的账号" }, { status: 400 });
  }

  await prisma.user.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
