"use client";

import { DictionaryEntry } from "@prisma/client";
import { useState, useEffect, useRef } from "react";

interface EditModalProps {
  entry: DictionaryEntry | null;
  onClose: () => void;
  onSave: (id: number, data: Partial<DictionaryEntry>) => Promise<void>;
}

export default function EditModal({ entry, onClose, onSave }: EditModalProps) {
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (entry) {
      setForm({
        hw: entry.hw ?? "",
        eId: entry.eId ?? "",
        pos: entry.pos ?? "",
        se2Id: entry.se2Id ?? "",
        sjTxt: entry.sjTxt ?? "",
        l: entry.l ?? "",
        df: entry.df ?? "",
        AI: entry.AI ?? "",
      });
    }
  }, [entry]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  if (!entry) return null;

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    await onSave(entry.id, form);
    setSaving(false);
    onClose();
  };

  const hideLemma = !!entry.pos && entry.pos.startsWith("n.");
  const hideSubject = entry.pos === "abbr.";

  const allFields = [
    { key: "hw", label: "词头", span: 2, hide: false },
    { key: "eId", label: "词条ID", span: 1, hide: false },
    { key: "pos", label: "词性", span: 1, hide: false },
    { key: "se2Id", label: "义项ID", span: 1, hide: false },
    { key: "l", label: "lemma", span: 1, hide: hideLemma },
    { key: "sjTxt", label: "学科标签", span: 2, hide: hideSubject },
    { key: "df", label: "义项", span: 2, hide: false },
    { key: "AI", label: "AI解释", span: 2, hide: false },
  ];

  const fields = allFields.filter((f) => !f.hide);

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh]"
    >
      {/* 遮罩 */}
      <div
        className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* 弹窗 */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-y-auto mx-4">
        {/* 头部 */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-800">编辑词条</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              sort_order: {entry.sort_order}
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
        <div className="p-6 grid grid-cols-2 gap-4">
          {fields.map(({ key, label, span }) => (
            <div key={key} className={span === 2 ? "col-span-2" : ""}>
              <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
                {label}
              </label>
              {key === "df" || key === "AI" || key === "sjTxt" ? (
                <textarea
                  value={form[key] ?? ""}
                  onChange={(e) => handleChange(key, e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all resize-none"
                />
              ) : (
                <input
                  type="text"
                  value={form[key] ?? ""}
                  onChange={(e) => handleChange(key, e.target.value)}
                  className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all"
                />
              )}
            </div>
          ))}
        </div>

        {/* 底部按钮 */}
        <div className="sticky bottom-0 bg-white border-t border-gray-100 px-6 py-4 rounded-b-2xl flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 text-sm font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-50"
          >
            {saving ? "保存中…" : "保存"}
          </button>
        </div>
      </div>
    </div>
  );
}
