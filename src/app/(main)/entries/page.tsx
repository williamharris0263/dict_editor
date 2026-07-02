"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { DictionaryEntry } from "@prisma/client";
import EntryTable from "@/components/EntryTable";
import EditModal from "@/components/EditModal";
import DeleteDialog from "@/components/DeleteDialog";
import AddEntryModal from "@/components/AddEntryModal";
import Pagination from "@/components/Pagination";
import { useAuth } from "@/lib/auth-context";

interface FetchResult {
  data: DictionaryEntry[];
  total: number;
  page: number;
  pageSize: number;
}

const PAGE_SIZE = 20;

/** 高级搜索文本输入 */
function FieldInput({
  label, field, advFields, setAdvFields,
}: {
  label: string; field: string;
  advFields: Record<string, string>;
  setAdvFields: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">{label}</label>
      <input
        type="text"
        value={advFields[field] ?? ""}
        onChange={(e) => setAdvFields((prev) => ({ ...prev, [field]: e.target.value }))}
        placeholder={label}
        className="w-full px-2.5 py-1.5 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all placeholder:text-slate-300"
      />
    </div>
  );
}

/** 高级搜索下拉选择 */
function FieldSelect({
  label, field, advFields, setAdvFields, options,
}: {
  label: string; field: string;
  advFields: Record<string, string>;
  setAdvFields: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  options: string[];
}) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">{label}</label>
      <select
        value={advFields[field] ?? ""}
        onChange={(e) => setAdvFields((prev) => ({ ...prev, [field]: e.target.value }))}
        className="w-full px-2.5 py-1.5 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt || "全部"}</option>
        ))}
      </select>
    </div>
  );
}

export default function EntriesPage() {
  const { hasRole, loading: authLoading } = useAuth();
  const canModify = hasRole("SENIOR_EDITOR", "ADMIN");

  const [entries, setEntries] = useState<DictionaryEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [displayPage, setDisplayPage] = useState(1);
  const [searchMode, setSearchMode] = useState<"simple" | "advanced">("simple");
  const [search, setSearch] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(true);
  const [appending, setAppending] = useState(false);
  const [editingEntry, setEditingEntry] = useState<DictionaryEntry | null>(null);
  const [deletingEntry, setDeletingEntry] = useState<DictionaryEntry | null>(null);
  const [addingAfter, setAddingAfter] = useState<number | null>(null);
  // 高级搜索字段
  const [advFields, setAdvFields] = useState<Record<string, string>>({});
  const [advSelectedTags, setAdvSelectedTags] = useState<string[]>([]);
  const [advTagLogic, setAdvTagLogic] = useState<"or" | "and">("or");
  const [tagPanelOpen, setTagPanelOpen] = useState(false);
  const [subjectTagList, setSubjectTagList] = useState<string[]>([]);

  const bottomSentinelRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const advTagPanelRef = useRef<HTMLDivElement>(null);

  const isJumpingRef = useRef(false);
  const appendingRef = useRef(false);
  const lastLoadedPageRef = useRef(1);
  const totalRef = useRef(0);
  const searchRef = useRef("");
  const displayPageRef = useRef(1);

  const searchModeRef = useRef(searchMode);
  const advParamsRef = useRef<Record<string, string>>({});
  appendingRef.current = appending;
  totalRef.current = total;
  searchRef.current = search;
  searchModeRef.current = searchMode;

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const hasMore = lastLoadedPageRef.current < totalPages;

  // ─── API ───
  const fetchPage = useCallback(async (
    p: number,
    s: string,
    mode: "simple" | "advanced" = "simple",
    adv?: Record<string, string>
  ): Promise<FetchResult> => {
    const params = new URLSearchParams({ page: String(p), pageSize: String(PAGE_SIZE), mode });
    if (mode === "advanced" && adv) {
      Object.entries(adv).forEach(([k, v]) => { if (v) params.set(k, v); });
    } else {
      params.set("search", s);
    }
    const res = await fetch(`/api/entries?${params}`);
    return res.json();
  }, []);

  // ─── Replace ───
  const loadPage = useCallback(async (pageNum: number, s: string, mode: "simple" | "advanced", adv?: Record<string, string>) => {
    setLoading(true);
    setDisplayPage(pageNum);
    displayPageRef.current = pageNum;
    const json = await fetchPage(pageNum, s, mode, adv);
    setEntries(json.data);
    setTotal(json.total);
    lastLoadedPageRef.current = pageNum;
    setLoading(false);
  }, [fetchPage]);

  // ─── Append ───
  const appendNextPage = useCallback(async () => {
    if (appendingRef.current || isJumpingRef.current) return;
    const next = lastLoadedPageRef.current + 1;
    if (next > Math.ceil(totalRef.current / PAGE_SIZE)) return;

    setAppending(true);
    const mode = searchModeRef.current;
    const json = mode === "advanced"
      ? await fetchPage(next, "", "advanced", advParamsRef.current)
      : await fetchPage(next, searchRef.current, "simple");
    setEntries((p) => [...p, ...json.data]);
    lastLoadedPageRef.current = next;
    setAppending(false);
  }, [fetchPage]);

  // ─── 页码同步 ───
  const syncPage = useCallback(() => {
    if (isJumpingRef.current || entries.length === 0) return;
    const container = containerRef.current;
    if (!container) return;

    const rows = container.querySelectorAll("[data-entry-row]");
    for (let i = 0; i < rows.length; i++) {
      const rect = (rows[i] as HTMLElement).getBoundingClientRect();
      if (rect.bottom > 140) {
        const so = Number((rows[i] as HTMLElement).dataset.sortOrder);
        if (!isNaN(so)) {
          const page = Math.ceil(so / PAGE_SIZE);
          if (page !== displayPageRef.current) {
            displayPageRef.current = page;
            setDisplayPage(page);
          }
        }
        return;
      }
    }
  }, [entries]);

  // ─── 首次加载 ───
  useEffect(() => { loadPage(1, "", "simple"); }, [loadPage]);

  // ─── 普通搜索 ───
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    isJumpingRef.current = true;
    setEntries([]);
    if (searchMode === "simple") {
      setSearch(inputValue);
      loadPage(1, inputValue, "simple").then(() => {
        window.scrollTo({ top: 10, behavior: "instant" as ScrollBehavior });
        setTimeout(() => { isJumpingRef.current = false; }, 500);
      });
    }
  };

  // ─── 高级搜索 ───
  const handleAdvancedSearch = () => {
    isJumpingRef.current = true;
    setEntries([]);
    setSearch("");
    const params: Record<string, string> = { ...advFields };
    if (advSelectedTags.length > 0) {
      params.sjTxt = advSelectedTags.join(",");
      params.tagLogic = advTagLogic;
    }
    advParamsRef.current = params;
    loadPage(1, "", "advanced", params).then(() => {
      window.scrollTo({ top: 10, behavior: "instant" as ScrollBehavior });
      setTimeout(() => { isJumpingRef.current = false; }, 500);
    });
  };

  // ─── 分页跳转 ───
  const handlePageChange = (newPage: number) => {
    if (newPage === displayPageRef.current && entries.length > 0) return;
    isJumpingRef.current = true;
    setEntries([]);
    if (searchMode === "advanced") {
      const params: Record<string, string> = { ...advFields };
      if (advSelectedTags.length > 0) {
        params.sjTxt = advSelectedTags.join(",");
        params.tagLogic = advTagLogic;
      }
      advParamsRef.current = params;
      loadPage(newPage, "", "advanced", params).then(() => {
        window.scrollTo({ top: 10, behavior: "instant" as ScrollBehavior });
        setTimeout(() => { isJumpingRef.current = false; }, 500);
      });
    } else {
      loadPage(newPage, search, "simple").then(() => {
        window.scrollTo({ top: 10, behavior: "instant" as ScrollBehavior });
        setTimeout(() => { isJumpingRef.current = false; }, 500);
      });
    }
  };

  // ─── 点击外部关闭学科标签面板 ───
  useEffect(() => {
    if (!tagPanelOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (advTagPanelRef.current && !advTagPanelRef.current.contains(e.target as Node)) {
        setTagPanelOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [tagPanelOpen]);

  // ─── 滚动 ↦ 页码即时同步 ───
  useEffect(() => {
    const onScroll = () => {
      if (isJumpingRef.current) return;
      // 即时更新，不等防抖——快速滚动时页码跟手变化
      syncPage();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [syncPage]);

  // ─── 底部哨兵 ↦ 追加 ───
  useEffect(() => {
    const sentinel = bottomSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (isJumpingRef.current) return;
        if (loading) return;
        if (!entry.isIntersecting) return;
        if (appendingRef.current) return;
        if (!hasMore) return;
        appendNextPage();
      },
      { rootMargin: "200px", threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [appendNextPage, hasMore, loading]);

  // ─── 编辑 / 删除 ───
  const handleEdit = (entry: DictionaryEntry) => setEditingEntry(entry);

  const handleSave = async (id: number, data: Partial<DictionaryEntry>) => {
    await fetch(`/api/entries/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
    });
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...data } : e)));
  };

  const handleDeleteRequest = (entry: DictionaryEntry) => setDeletingEntry(entry);

  const handleDeleteConfirm = async (id: number) => {
    await fetch(`/api/entries/${id}`, { method: "DELETE" });
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setTotal((prev) => prev - 1);
  };

  // ─── 添加词条 ───
  const handleAdd = (afterSortOrder: number) => {
    setAddingAfter(afterSortOrder);
  };

  const handleSaveNew = async (data: Record<string, string | number> & { afterSortOrder: number }) => {
    const res = await fetch("/api/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      // 添加成功后重新加载当前页，保证 sort_order 和分页一致
      const mode = searchModeRef.current;
      if (mode === "advanced") {
        await loadPage(displayPageRef.current, "", "advanced", advParamsRef.current);
      } else {
        await loadPage(displayPageRef.current, searchRef.current, "simple");
      }
    }
  };

  return (
    <div className="max-w-[90rem] mx-auto px-8 py-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-800 tracking-tight">词条列表</h2>
          <p className="text-sm text-slate-400 mt-0.5">共 {total.toLocaleString()} 条记录</p>
        </div>
        <div className="flex items-center gap-3">
          {/* 搜索模式切换 */}
          <div className="flex bg-gray-100 rounded-lg p-0.5">
            <button
              onClick={() => setSearchMode("simple")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                searchMode === "simple" ? "bg-white text-slate-700 shadow-sm" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              普通
            </button>
            <button
              onClick={() => setSearchMode("advanced")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                searchMode === "advanced" ? "bg-white text-slate-700 shadow-sm" : "text-slate-400 hover:text-slate-600"
              }`}
            >
              高级
            </button>
          </div>

          {searchMode === "simple" ? (
            <form onSubmit={handleSearch} className="flex items-center gap-2">
              <input
                type="text" value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="搜索词头…"
                className="w-56 px-3 py-2 text-sm text-slate-700 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all placeholder:text-slate-300"
              />
              <button type="submit" className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-white border border-transparent hover:border-gray-200 rounded-xl transition-all">
                搜索
              </button>
            </form>
          ) : (
            <button onClick={handleAdvancedSearch} className="px-4 py-2 text-sm font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors">
              搜索
            </button>
          )}
        </div>
      </div>

      {/* 高级搜索面板 */}
      {searchMode === "advanced" && (
        <div className="mb-4 p-4 bg-white rounded-xl border border-gray-200 space-y-3">
          {/* 第一行 */}
          <div className="grid grid-cols-5 gap-3">
            <FieldInput label="词头" field="hw" advFields={advFields} setAdvFields={setAdvFields} />
            <FieldSelect label="词性" field="pos" advFields={advFields} setAdvFields={setAdvFields} options={["", "n.", "abbr."]} />
            <FieldInput label="lemma" field="l" advFields={advFields} setAdvFields={setAdvFields} />
            <FieldInput label="词条ID" field="eId" advFields={advFields} setAdvFields={setAdvFields} />
            <FieldInput label="义项ID" field="se2Id" advFields={advFields} setAdvFields={setAdvFields} />
          </div>

          {/* 第二行 */}
          <div className="grid grid-cols-2 gap-3">
            <FieldInput label="义项" field="df" advFields={advFields} setAdvFields={setAdvFields} />
            <FieldInput label="AI解释" field="AI" advFields={advFields} setAdvFields={setAdvFields} />
          </div>

          {/* 学科标签：点击激活后展开 */}
          <div ref={advTagPanelRef}>
            <label className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">学科标签</label>
            <div
              onClick={() => {
                if (!tagPanelOpen && subjectTagList.length === 0) {
                  fetch("/api/subject-tags")
                    .then((r) => r.json())
                    .then((d) => setSubjectTagList(d.tags));
                }
                setTagPanelOpen(!tagPanelOpen);
              }}
              className={`w-full px-2.5 py-1.5 text-sm rounded-lg border transition-all cursor-pointer ${
                tagPanelOpen
                  ? "border-slate-300 bg-white ring-2 ring-slate-200"
                  : "border-gray-100 bg-gray-50 hover:border-gray-200"
              } ${
                advSelectedTags.length > 0 ? "text-slate-700" : "text-slate-300"
              }`}
            >
              {advSelectedTags.length > 0
                ? advSelectedTags.slice(0, 5).join(" ") + (advSelectedTags.length > 5 ? ` +${advSelectedTags.length - 5}` : "")
                : "点击选择学科标签…"}
            </div>
            {tagPanelOpen && (
              <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] text-slate-400">
                    已选 {advSelectedTags.length} 个
                  </span>
                  <div className="flex items-center gap-2">
                    {advSelectedTags.length > 1 && (
                      <div className="flex items-center gap-0.5 text-[11px]">
                        <button
                          onClick={() => setAdvTagLogic("or")}
                          className={`px-2 py-0.5 rounded ${advTagLogic === "or" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-600"}`}
                        >OR</button>
                        <button
                          onClick={() => setAdvTagLogic("and")}
                          className={`px-2 py-0.5 rounded ${advTagLogic === "and" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-slate-600"}`}
                        >AND</button>
                      </div>
                    )}
                    {advSelectedTags.length > 0 && (
                      <button
                        onClick={() => setAdvSelectedTags([])}
                        className="text-[11px] text-slate-400 hover:text-red-500"
                      >清除</button>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                  {subjectTagList.map((tag) => {
                    const active = advSelectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        onClick={() => setAdvSelectedTags((prev) => active ? prev.filter((t) => t !== tag) : [...prev, tag])}
                        className={`px-2 py-0.5 text-[11px] rounded-md border transition-colors ${
                          active
                            ? "bg-slate-800 text-white border-slate-800"
                            : "bg-white text-slate-500 border-gray-200 hover:border-slate-300 hover:text-slate-700"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* sticky 分页器（带跳转） */}
      <div className="sticky top-0 z-10 bg-gray-50/95 backdrop-blur-sm -mx-8 px-8 py-2 mb-4">
        <Pagination page={displayPage} pageSize={PAGE_SIZE} total={total} onChange={handlePageChange} />
      </div>

      {/* 数据区 */}
      <div ref={containerRef} className="bg-white rounded-2xl shadow-sm border border-gray-100" style={{ overflowAnchor: "auto" }}>
        {loading && entries.length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-5 h-5 border-2 border-slate-200 border-t-slate-400 rounded-full animate-spin" />
          </div>
        ) : entries.length > 0 ? (
          <EntryTable entries={entries} onEdit={handleEdit} onDelete={handleDeleteRequest} onAdd={handleAdd} canModify={canModify} />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <svg className="w-10 h-10 mb-3 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <p className="text-sm">未找到匹配的词条</p>
          </div>
        )}

        {/* 底部哨兵 — 懒加载 */}
        <div ref={bottomSentinelRef} className="flex items-center justify-center min-h-[60px] border-t border-gray-50">
          {appending && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <div className="w-4 h-4 border-2 border-slate-200 border-t-slate-400 rounded-full animate-spin" />
              加载中…
            </div>
          )}
          {!hasMore && entries.length > 0 && !appending && (
            <span className="text-xs text-slate-300">已加载全部 {total.toLocaleString()} 条记录</span>
          )}
        </div>
      </div>

      {editingEntry && (<EditModal entry={editingEntry} onClose={() => setEditingEntry(null)} onSave={handleSave} />)}
      {deletingEntry && (<DeleteDialog entry={deletingEntry} onClose={() => setDeletingEntry(null)} onConfirm={handleDeleteConfirm} />)}
      {addingAfter !== null && (() => {
        const sorted = [...entries].sort((a, b) => a.sort_order - b.sort_order);
        const prevEntry = addingAfter > 0
          ? sorted.find(e => e.sort_order === addingAfter) ?? null
          : null;
        const nextEntry = sorted.find(e => e.sort_order > addingAfter) ?? null;
        const prevHw = prevEntry?.hw ?? null;
        const nextHw = nextEntry?.hw ?? null;
        const prevDf = prevEntry?.df ?? null;
        const nextDf = nextEntry?.df ?? null;
        // 前后词条的 eId 相同时，锁定词条ID和词头
        const sameEId = prevEntry && nextEntry && prevEntry.eId === nextEntry.eId;
        const lockedEId = sameEId ? prevEntry!.eId : null;
        const lockedHw = sameEId ? prevEntry!.hw : null;
        return (
          <AddEntryModal
            afterSortOrder={addingAfter}
            prevHw={prevHw}
            nextHw={nextHw}
            prevDf={prevDf}
            nextDf={nextDf}
            lockedEId={lockedEId}
            lockedHw={lockedHw}
            onClose={() => setAddingAfter(null)}
            onSave={handleSaveNew}
          />
        );
      })()}
      </div>
  );
}
