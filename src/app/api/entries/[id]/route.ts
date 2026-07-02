import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, AuthError } from "@/lib/auth";

/** 权限检查辅助 */
async function checkModifyPerm(request: NextRequest) {
  try {
    await requireRole(request, "SENIOR_EDITOR", "ADMIN");
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
  return null;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const permError = await checkModifyPerm(request);
  if (permError) return permError;

  const id = parseInt(params.id);
  const body = await request.json();

  const updated = await prisma.dictionaryEntry.update({
    where: { id },
    data: body,
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const permError = await checkModifyPerm(request);
  if (permError) return permError;

  const id = parseInt(params.id);

  // 软删除：仅标记 deleted=true，不真正删除记录
  await prisma.dictionaryEntry.update({
    where: { id },
    data: { deleted: true },
  });

  return NextResponse.json({ success: true });
}
