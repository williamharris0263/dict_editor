"use client";

import { DictionaryEntry } from "@prisma/client";
import React, { useState } from "react";

interface EntryTableProps {
  entries: DictionaryEntry[];
  onEdit: (entry: DictionaryEntry) => void;
  onDelete: (entry: DictionaryEntry) => void;
  onAdd: (afterSortOrder: number) => void;
  canModify: boolean;
}

/** 判断是否为缩略词 */
const isAbbr = (pos: string | null) => pos === "abbr.";

/** 判断是否为名词 */
const isNoun = (pos: string | null) => !!pos && pos.startsWith("n.");

export default function EntryTable({ entries, onEdit, onDelete, onAdd, canModify }: EntryTableProps) {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const toggleExpand = (id: number) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="overflow-x-auto">
      {/* 表头 */}
      <div className="flex items-center border-b border-gray-100 text-xs font-medium text-slate-400 uppercase tracking-wider">
        <div className="w-12 text-center py-3 px-2 flex-shrink-0">#</div>
        <div className="w-40 text-center py-3 px-2 flex-shrink-0">词头</div>
        <div className="w-16 text-center py-3 px-2 flex-shrink-0">词性</div>
        <div className="w-44 text-center py-3 px-2 flex-shrink-0">义项</div>
        <div className="flex-1 min-w-0 text-center py-3 px-2">lemma</div>
        <div className="w-28 text-center py-3 px-2 flex-shrink-0">学科标签</div>
        <div className="flex-[2] min-w-0 text-center py-3 px-2">AI解释</div>
        <div className="w-24 text-center py-3 px-2 flex-shrink-0">操作</div>
      </div>

      {/* 插入行触发器 (hover 显示) — 仅可修改用户可见 */}
      {canModify && entries.length > 0 && (
        <InsertTrigger afterSortOrder={0} onAdd={onAdd} hasRows={true} />
      )}

      {/* 行 */}
      {entries.map((entry) => {
        const isExpanded = expandedId === entry.id;
        const hideLemma = isNoun(entry.pos);
        const hideSubject = isAbbr(entry.pos);

        return (
          <React.Fragment key={entry.id}>
            {/* 主行 — 固定 3 行高度，垂直居中 */}
            <div
              data-entry-row
              data-sort-order={entry.sort_order}
              className={`flex items-center group transition-colors cursor-pointer border-b border-gray-50 h-20 ${
                isExpanded
                  ? "bg-blue-50/60 hover:bg-blue-50/80"
                  : "hover:bg-gray-50/50"
              }`}
              onClick={() => toggleExpand(entry.id)}
            >
              <div className="w-12 text-center py-1 px-2 text-slate-400 font-mono text-xs flex-shrink-0">
                {entry.sort_order}
              </div>
              <div className="w-40 py-1 px-2 text-slate-800 font-medium flex-shrink-0 text-left">
                <div className="line-clamp-3">{entry.hw || "-"}</div>
              </div>
              <div className="w-16 py-1 px-2 flex-shrink-0 text-left">
                {entry.pos ? (
                  <span className="inline-block px-1.5 py-0.5 rounded-md bg-gray-100 text-xs text-slate-500 font-medium whitespace-nowrap">
                    {entry.pos}
                  </span>
                ) : (
                  <span className="text-slate-300">-</span>
                )}
              </div>
              <div className="w-44 py-1 px-2 text-slate-500 leading-relaxed flex-shrink-0 text-left">
                <div className="line-clamp-3">{entry.df || "-"}</div>
              </div>
              <div className="flex-1 min-w-0 py-1 px-2 text-slate-500 leading-relaxed text-left">
                <div className="line-clamp-3">{entry.l || "-"}</div>
              </div>
              <div className="w-28 py-1 px-2 text-slate-500 leading-relaxed flex-shrink-0 text-left">
                <div className="line-clamp-3">{entry.sjTxt || "-"}</div>
              </div>
              <div className="flex-[2] min-w-0 py-1 px-2 text-slate-500 leading-relaxed text-left">
                <div className="line-clamp-2">{entry.AI || "-"}</div>
              </div>
              <div className="w-24 py-1 px-2 flex-shrink-0">
                {canModify && (
                  <div
                    className="flex items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => onEdit(entry)}
                      title="编辑"
                      className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-300 hover:text-slate-600 hover:bg-gray-100 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => onDelete(entry)}
                      title="删除"
                      className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 手风琴展开详情 */}
            {isExpanded && (
              <div
                className="bg-gray-50/70 border-b border-gray-100"
                onDoubleClick={() => toggleExpand(entry.id)}
              >
                <div className="px-6 py-5 space-y-4">
                  {/* 词头 | 词性 */}
                  <div className="grid grid-cols-2 gap-x-8">
                    <div>
                      <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">词头</div>
                      <div className="text-slate-700">{entry.hw || "-"}</div>
                    </div>
                    <div>
                      <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">词性</div>
                      <div className="text-slate-700">{entry.pos || "-"}</div>
                    </div>
                  </div>

                  {/* lemma（如果有） */}
                  {!hideLemma && (
                    <div>
                      <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">lemma</div>
                      <div className="text-slate-700 leading-relaxed">{entry.l || "-"}</div>
                    </div>
                  )}

                  {/* 学科标签 | 义项，无学科标签则义项独占 */}
                  {hideSubject ? (
                    <div>
                      <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">义项</div>
                      <div className="text-slate-700 leading-relaxed whitespace-pre-wrap text-sm">{entry.df || "-"}</div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-x-8">
                      <div>
                        <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">学科标签</div>
                        <div className="text-slate-700 leading-relaxed">{entry.sjTxt || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">义项</div>
                        <div className="text-slate-700 leading-relaxed whitespace-pre-wrap text-sm">{entry.df || "-"}</div>
                      </div>
                    </div>
                  )}

                  {/* AI解释 */}
                  <div>
                    <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">AI解释</div>
                    <div className="text-slate-700 leading-relaxed whitespace-pre-wrap text-sm">{entry.AI || "-"}</div>
                  </div>
                </div>
              </div>
            )}

            {/* 本行之后的插入触发器 — 仅可修改用户可见 */}
            {canModify && (
              <InsertTrigger afterSortOrder={entry.sort_order} onAdd={onAdd} hasRows={true} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/** 行间插入触发器：默认细小不可见，hover 时显示 + 按钮 */
function InsertTrigger({
  afterSortOrder,
  onAdd,
  hasRows,
}: {
  afterSortOrder: number;
  onAdd: (afterSortOrder: number) => void;
  hasRows: boolean;
}) {
  return (
    <div
      className={`group flex items-center justify-center transition-[height] duration-100 ease-out
        ${hasRows ? "h-2 hover:h-[34px]" : "h-[34px]"}
        hover:bg-blue-50/40 cursor-default`}
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          onAdd(afterSortOrder);
        }}
        className="opacity-0 group-hover:opacity-100
          w-6 h-6 rounded-full bg-blue-500 hover:bg-blue-600 text-white
          flex items-center justify-center shadow-sm hover:shadow-md
          active:scale-90 transition-[opacity,transform] duration-100"
        title={afterSortOrder <= 0 ? "在最前面添加" : `在第 ${afterSortOrder} 条之后添加`}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
        </svg>
      </button>
    </div>
  );
}