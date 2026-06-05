import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** 从文本中提取所有 【...】 标签 */
function extractTags(text: string | null): string[] {
  if (!text) return [];
  const matches = text.match(/【[^】]+】/g);
  return matches ?? [];
}

export async function GET() {
  // 全量拉取 sjTxt 和 df 字段（仅这两列包含标签）
  const rows = await prisma.dictionaryEntry.findMany({
    select: { sjTxt: true, df: true },
  });

  const tagSet = new Set<string>();
  for (const row of rows) {
    for (const tag of extractTags(row.sjTxt)) tagSet.add(tag);
    for (const tag of extractTags(row.df)) tagSet.add(tag);
  }

  // 按标签文本排序
  const tags = Array.from(tagSet).sort((a, b) => a.localeCompare(b, "zh"));

  return NextResponse.json({ tags });
}
