"use client";

import { useState, useEffect, useRef } from "react";
import { nanoid } from "nanoid";

interface AddEntryModalProps {
  /** 插入位置：新条目将排在 afterSortOrder 之后（0 表示最前面） */
  afterSortOrder: number;
  /** 前一条词头（插入位置的上一条），null 表示插入到最前面 */
  prevHw: string | null;
  /** 后一条词头（插入位置的下一条），null 表示插入到最后面 */
  nextHw: string | null;
  /** 前一条义项（仅锁定模式需要） */
  prevDf: string | null;
  /** 后一条义项（仅锁定模式需要） */
  nextDf: string | null;
  /** 当前后词条的 eId 相同时，锁定词条ID为此值 */
  lockedEId: string | null;
  /** 当前后词条的 eId 相同时，锁定词头为此值 */
  lockedHw: string | null;
  onClose: () => void;
  onSave: (data: Record<string, string | number> & { afterSortOrder: number }) => Promise<void>;
}

/** 分隔小图标：词头 ▸ 义项 */
function ChevronSep() {
  return (
    <svg className="inline-block w-2 h-2 mx-0.5 text-slate-300 align-middle" fill="currentColor" stroke="none" viewBox="0 0 8 10">
      <polygon points="0,0 8,5 0,10" />
    </svg>
  );
}

/** 从词头提取字部（第一个字符的小写形式） */
function getRadical(hw: string): string {
  if (!hw) return "";
  return hw.charAt(0).toLowerCase();
}

export default function AddEntryModal({ afterSortOrder, prevHw, nextHw, prevDf, nextDf, lockedEId, lockedHw, onClose, onSave }: AddEntryModalProps) {
  const isLocked = lockedEId !== null;
  const [form, setForm] = useState<Record<string, string>>({
    hw: lockedHw ?? "",
    eId: lockedEId ?? "",
    pos: "",
    se2Id: "",
    sjTxt: "",
    l: "",
    df: "",
    AI: "",
  });
  const [saving, setSaving] = useState(false);
  const [subjectTagList, setSubjectTagList] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagPanelOpen, setTagPanelOpen] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const tagPanelRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭学科标签面板
  useEffect(() => {
    if (!tagPanelOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (tagPanelRef.current && !tagPanelRef.current.contains(e.target as Node)) {
        setTagPanelOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [tagPanelOpen]);

  // 获取学科标签列表
  useEffect(() => {
    fetch("/api/subject-tags")
      .then((r) => r.json())
      .then((d) => setSubjectTagList(d.tags));
  }, []);

  // ESC 关闭
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // 一键生成词条ID：字部 + # + 10位nanoid
  const handleGenEId = () => {
    const radical = getRadical(form.hw);
    setForm((prev) => ({ ...prev, eId: `${radical}#${nanoid(10)}` }));
  };

  // 一键生成义项ID：字部 + 14位nanoid
  const handleGenSe2Id = () => {
    const radical = getRadical(form.hw);
    setForm((prev) => ({ ...prev, se2Id: `${radical}${nanoid(14)}` }));
  };

  // 切换标签选中
  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    // 将选中的学科标签合并写入 sjTxt 字段（用空格连接）
    const data = { ...form };
    if (selectedTags.length > 0) {
      data.sjTxt = selectedTags.join(" ");
    }
    await onSave({ ...data, afterSortOrder });
    setSaving(false);
    onClose();
  };

  const posOptions = ["", "n.", "abbr."];

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[6vh]"
    >
      {/* 遮罩 */}
      <div
        className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* 弹窗 */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto mx-4">
        {/* 头部 */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 rounded-t-2xl flex items-center justify-between z-10">
          <div>
            <h2 className="text-base font-semibold text-slate-800">添加词条</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isLocked
                ? <>插入位置：{prevHw}<ChevronSep /><span className="text-[10px] text-slate-400">{prevDf}</span> <span className="mx-0.5">和</span> {nextHw}<ChevronSep /><span className="text-[10px] text-slate-400">{nextDf}</span> 之间</>
                : <>插入位置：{prevHw || "（开头）"} 和 {nextHw || "（结尾）"} 之间</>
              }
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-gray-100 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 表单 */}
        <div className="p-6 space-y-4">
          {/* 第一行：词条ID + 词头 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
                词条ID {isLocked && <span className="text-amber-500">🔒</span>}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.eId}
                  onChange={(e) => handleChange("eId", e.target.value)}
                  disabled={isLocked}
                  placeholder={isLocked ? "" : "如 w#aT_nE96pjo"}
                  className={`flex-1 px-3 py-2 text-sm rounded-xl border transition-all ${
                    isLocked
                      ? "text-slate-500 bg-amber-50 border-amber-200 cursor-not-allowed"
                      : "text-slate-700 bg-gray-50 border-gray-100 focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent"
                  }`}
                />
                {!isLocked && (
                  <button
                    type="button"
                    onClick={handleGenEId}
                    title="一键生成（字部#10位随机ID）"
                    className="shrink-0 px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 border border-gray-100 rounded-xl transition-colors"
                  >
                    ✨生成
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
                词头 {isLocked ? <span className="text-amber-500">🔒</span> : <span className="text-red-400">*</span>}
              </label>
              <input
                type="text"
                value={form.hw}
                onChange={(e) => handleChange("hw", e.target.value)}
                disabled={isLocked}
                placeholder={isLocked ? "" : "必填"}
                className={`w-full px-3 py-2 text-sm rounded-xl border transition-all ${
                  isLocked
                    ? "text-slate-500 bg-amber-50 border-amber-200 cursor-not-allowed"
                    : "text-slate-700 bg-gray-50 border-gray-100 focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent"
                }`}
              />
            </div>
          </div>

          {/* 第二行：词性 + 义项ID */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
                词性
              </label>
              <select
                value={form.pos}
                onChange={(e) => handleChange("pos", e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all"
              >
                {posOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt || "（不选）"}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
                义项ID
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.se2Id}
                  onChange={(e) => handleChange("se2Id", e.target.value)}
                  placeholder='如 w4eGWIPUSTuQ'
                  className="flex-1 px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={handleGenSe2Id}
                  title="一键生成（字部14位随机ID）"
                  className="shrink-0 px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 border border-gray-100 rounded-xl transition-colors"
                >
                  ✨生成
                </button>
              </div>
            </div>
          </div>

          {/* 第三～五行：仅在选择词性后显示 */}
          {form.pos && (
            <>
              {/* abbr. 模式：lemma → 义项 → AI解释 */}
              {form.pos === "abbr." && (
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
                    lemma
                  </label>
                  <input
                    type="text"
                    value={form.l}
                    onChange={(e) => handleChange("l", e.target.value)}
                    className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all"
                  />
                </div>
              )}

              {/* n. 模式：学科标签 → 义项 → AI解释 */}
              {form.pos === "n." && (
                <div ref={tagPanelRef}>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
                    学科标签
                  </label>
                  <div
                    onClick={() => setTagPanelOpen(!tagPanelOpen)}
                    className={`w-full px-3 py-2 text-sm rounded-xl border transition-all cursor-pointer ${
                      tagPanelOpen
                        ? "border-slate-300 bg-white ring-2 ring-slate-200"
                        : "border-gray-100 bg-gray-50 hover:border-gray-200"
                    } ${
                      selectedTags.length > 0 ? "text-slate-700" : "text-slate-300"
                    }`}
                  >
                    {selectedTags.length > 0
                      ? selectedTags.slice(0, 5).join(" ") + (selectedTags.length > 5 ? ` +${selectedTags.length - 5}` : "")
                      : "点击选择学科标签…"}
                  </div>
                  {tagPanelOpen && (
                    <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] text-slate-400">
                          已选 {selectedTags.length} 个
                        </span>
                        {selectedTags.length > 0 && (
                          <button
                            onClick={() => setSelectedTags([])}
                            className="text-[11px] text-slate-400 hover:text-red-500"
                          >
                            清除
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                        {subjectTagList.map((tag) => {
                          const active = selectedTags.includes(tag);
                          return (
                            <button
                              type="button"
                              key={tag}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleTag(tag);
                              }}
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
              )}

              {/* 义项（n. 和 abbr. 共用） */}
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
                  义项
                </label>
                <textarea
                  value={form.df}
                  onChange={(e) => handleChange("df", e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all resize-none"
                />
              </div>

              {/* AI解释（n. 和 abbr. 共用） */}
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
                  AI解释
                </label>
                <textarea
                  value={form.AI}
                  onChange={(e) => handleChange("AI", e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all resize-none"
                />
              </div>
            </>
          )}
        </div>

        {/* 底部按钮 */}
        <div className="sticky bottom-0 bg-white border-t border-gray-100 px-6 py-4 rounded-b-2xl flex items-center justify-between">
          <p className="text-xs text-slate-400">
            词头为必填项
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !form.hw.trim()}
              className="px-5 py-2 text-sm font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-50"
            >
              {saving ? "添加中…" : "添加词条"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
