import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  const body = await request.json();

  const updated = await prisma.dictionaryEntry.update({
    where: { id },
    data: body,
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);

  // 软删除：仅标记 deleted=true，不真正删除记录
  await prisma.dictionaryEntry.update({
    where: { id },
    data: { deleted: true },
  });

  return NextResponse.json({ success: true });
}
