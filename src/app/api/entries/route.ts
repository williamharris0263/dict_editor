import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, AuthError } from "@/lib/auth";

/** 普通搜索标准化：忽略空格 . ' / - ( ) 、& ↔ and、小写 */
function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[.\'\/\-\(\)]/g, "")
    .replace(/&/g, "and");
}

/** 高级搜索标准化：忽略标点符号但保留空格 */
function normalizeAdvanced(s: string): string {
  return s
    .toLowerCase()
    .replace(/[.\'\/\-\(\)]/g, "")
    .replace(/&/g, "and");
}

/** 通配符 * → .* 、 ? → .? */
function toRegex(raw: string): string {
  const escaped = raw.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  return "^" + escaped.replace(/\*/g, ".*").replace(/\?/g, ".?");
}

const ADVANCED_FIELDS = ["hw", "pos", "df", "l", "sjTxt", "AI", "eId", "se2Id"] as const;

// ─── 缓存：同一次搜索只拉全库一次，翻页直接命中 ───
const cache = new Map<string, { ids: number[]; total: number; ts: number }>();
const CACHE_MAX = 20;
const CACHE_TTL = 60_000; // 60s

function cacheGet(key: string): { ids: number[]; total: number } | null {
  const entry = cache.get(key);
  if (!entry || Date.now() - entry.ts > CACHE_TTL) {
    if (entry) cache.delete(key);
    return null;
  }
  return entry;
}

function cacheSet(key: string, ids: number[], total: number) {
  if (cache.size >= CACHE_MAX) {
    let oldestKey = "";
    let oldestTs = Infinity;
    cache.forEach((v, k) => {
      if (v.ts < oldestTs) { oldestTs = v.ts; oldestKey = k; }
    });
    cache.delete(oldestKey);
  }
  cache.set(key, { ids, total, ts: Date.now() });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const pageSize = parseInt(searchParams.get("pageSize") ?? "20");
  const mode = searchParams.get("mode") ?? "simple";

  // ─── 高级搜索 ───
  if (mode === "advanced") {
    const queries: { field: string; norm: string }[] = [];
    let tagTerms: string[] = [];
    let tagLogic: "or" | "and" = "or";

    for (const f of ADVANCED_FIELDS) {
      const val = searchParams.get(f)?.trim();
      if (!val) continue;
      if (f === "sjTxt") {
        tagTerms = val.split(",").map((t) => normalizeAdvanced(t.trim())).filter(Boolean);
        tagLogic = (searchParams.get("tagLogic") as "or" | "and") || "or";
      } else {
        queries.push({ field: f, norm: normalizeAdvanced(val) });
      }
    }

    if (queries.length === 0 && tagTerms.length === 0) {
      const total = await prisma.dictionaryEntry.count({ where: { deleted: false } });
      const data = await prisma.dictionaryEntry.findMany({
        where: { deleted: false },
        orderBy: { sort_order: "asc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      });
      return NextResponse.json({ data, total, page, pageSize });
    }

    // 缓存 key
    const cacheKey = `adv:${searchParams.toString()}`;
    let cached = cacheGet(cacheKey);

    if (cached) {
      // 命中缓存：按 ID 批量查当前页
      const start = (page - 1) * pageSize;
      const pageIds = cached.ids.slice(start, start + pageSize);
      const data = await prisma.dictionaryEntry.findMany({
        where: { id: { in: pageIds }, deleted: false },
        orderBy: { sort_order: "asc" },
      });
      return NextResponse.json({ data, total: cached.total, page, pageSize });
    }

    // 首次：全量拉取 + JS 过滤
    const all = await prisma.dictionaryEntry.findMany({ where: { deleted: false }, orderBy: { sort_order: "asc" } });
    const matchedIds: number[] = [];

    for (const entry of all) {
      let ok = true;
      for (const q of queries) {
        const raw = (entry as any)[q.field] as string | null;
        if (!raw || !normalizeAdvanced(raw).includes(q.norm)) { ok = false; break; }
      }
      if (!ok) continue;

      if (tagTerms.length > 0) {
        const combined = normalizeAdvanced((entry.sjTxt ?? "") + " " + (entry.df ?? ""));
        if (tagLogic === "or") {
          if (!tagTerms.some((t) => combined.includes(t))) continue;
        } else {
          if (!tagTerms.every((t) => combined.includes(t))) continue;
        }
      }
      matchedIds.push(entry.id);
    }

    const total = matchedIds.length;
    cacheSet(cacheKey, matchedIds, total);

    const start = (page - 1) * pageSize;
    const pageIds = matchedIds.slice(start, start + pageSize);
    const data = await prisma.dictionaryEntry.findMany({
      where: { id: { in: pageIds }, deleted: false },
      orderBy: { sort_order: "asc" },
    });

    return NextResponse.json({ data, total, page, pageSize });
  }

  // ─── 普通搜索 ───
  const keyword = searchParams.get("search") ?? "";

  if (!keyword) {
    const total = await prisma.dictionaryEntry.count({ where: { deleted: false } });
    const data = await prisma.dictionaryEntry.findMany({
      orderBy: { sort_order: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return NextResponse.json({ data, total, page, pageSize });
  }

  // 缓存 key
  const searchCacheKey = `simple:${keyword}`;
  let cachedSimple = cacheGet(searchCacheKey);

  if (cachedSimple) {
    const start = (page - 1) * pageSize;
    const pageIds = cachedSimple.ids.slice(start, start + pageSize);
    const data = await prisma.dictionaryEntry.findMany({
      where: { id: { in: pageIds }, deleted: false },
      orderBy: { sort_order: "asc" },
    });
    return NextResponse.json({ data, total: cachedSimple.total, page, pageSize });
  }

  const all = await prisma.dictionaryEntry.findMany({ where: { deleted: false }, orderBy: { sort_order: "asc" } });

  const hasWildcard = /[*?]/.test(keyword);
  const normKeyword = normalize(keyword);
  const regexCI = hasWildcard ? new RegExp(toRegex(keyword), "i") : null;
  const exactRegexCI = hasWildcard ? new RegExp(toRegex(keyword) + "$", "i") : null;
  const exactRegexCS = hasWildcard ? new RegExp(toRegex(keyword) + "$") : null;

  type Scored = { id: number; priority: number };
  const scored: Scored[] = [];

  for (const entry of all) {
    const hw = entry.hw;
    const normHw = normalize(hw);
    let p = -1;

    if (hasWildcard ? exactRegexCS!.test(hw) : hw === keyword) {
      p = 0;
    } else if (hasWildcard ? exactRegexCI!.test(hw) : hw.toLowerCase() === keyword.toLowerCase()) {
      p = 1;
    } else if (normHw === normKeyword) {
      p = 2;
    } else if (hasWildcard ? regexCI!.test(normHw) : normHw.startsWith(normKeyword)) {
      p = 3;
    }

    if (p >= 0) scored.push({ id: entry.id, priority: p });
  }

  scored.sort((a, b) => a.priority - b.priority || a.id - b.id);
  const sortedIds = scored.map((s) => s.id);
  const total = sortedIds.length;
  cacheSet(searchCacheKey, sortedIds, total);

  const start = (page - 1) * pageSize;
  const pageIds = sortedIds.slice(start, start + pageSize);
  const data = await prisma.dictionaryEntry.findMany({
    where: { id: { in: pageIds }, deleted: false },
    orderBy: { sort_order: "asc" },
  });

  return NextResponse.json({ data, total, page, pageSize });
}

export async function POST(request: NextRequest) {
  try {
    await requireRole(request, "SENIOR_EDITOR", "ADMIN");
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }

  const body = await request.json();
  const { afterSortOrder, ...fields } = body as {
    afterSortOrder?: number;
    hw: string;
    eId?: string;
    pos?: string;
    se2Id?: string;
    sjTxt?: string;
    l?: string;
    df?: string;
    AI?: string;
  };

  const entry = await prisma.$transaction(async (tx) => {
    let newSortOrder: number;
    const after = typeof afterSortOrder === "number" ? afterSortOrder : 0;

    if (after <= 0) {
      newSortOrder = 1;
      await tx.$executeRaw`UPDATE DictionaryEntry SET sort_order = sort_order + 1`;
    } else {
      newSortOrder = after + 1;
      await tx.$executeRaw`UPDATE DictionaryEntry SET sort_order = sort_order + 1 WHERE sort_order > ${after}`;
    }

    return tx.dictionaryEntry.create({
      data: {
        eId: fields.eId ?? "",
        hw: fields.hw,
        pos: fields.pos ?? "",
        se2Id: fields.se2Id ?? "",
        sjTxt: fields.sjTxt ?? "",
        l: fields.l ?? "",
        df: fields.df ?? "",
        AI: fields.AI ?? "",
        sort_order: newSortOrder,
      },
    });
  });

  return NextResponse.json(entry, { status: 201 });
}
