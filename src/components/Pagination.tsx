"use client";

import { useState } from "react";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, pageSize, total, onChange }: PaginationProps) {
  const totalPages = Math.ceil(total / pageSize);
  const [jumpValue, setJumpValue] = useState("");

  if (totalPages <= 1 && total === 0) return null;

  const handleJump = () => {
    const num = parseInt(jumpValue, 10);
    if (!isNaN(num) && num >= 1 && num <= totalPages) {
      onChange(num);
      setJumpValue("");
    }
  };

  return (
    <div className="flex items-center justify-between">
      <p className="text-xs text-slate-400">
        共 {total.toLocaleString()} 条，第 {page}/{totalPages || "-"} 页
      </p>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          上一页
        </button>

        {(() => {
          const nums: number[] = [];
          for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
              nums.push(i);
            }
          }
          const unique = nums.filter((v, i, a) => a.indexOf(v) === i);
          const result: (number | "...")[] = [];
          for (let i = 0; i < unique.length; i++) {
            if (i > 0 && unique[i] - unique[i - 1] > 1) result.push("...");
            result.push(unique[i]);
          }
          return result.map((p, i) =>
            p === "..." ? (
              <span key={`d-${i}`} className="px-2 text-xs text-slate-300">…</span>
            ) : (
              <button
                key={p}
                onClick={() => onChange(p)}
                className={`w-8 h-8 text-xs font-medium rounded-lg transition-colors ${
                  p === page
                    ? "bg-slate-800 text-white"
                    : "text-slate-500 hover:text-slate-700 hover:bg-gray-100"
                }`}
              >
                {p}
              </button>
            )
          );
        })()}

        <button
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          下一页
        </button>

        {/* 页码跳转 */}
        <span className="text-xs text-slate-300 mx-1">|</span>
        <input
          type="text"
          value={jumpValue}
          onChange={(e) => setJumpValue(e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && handleJump()}
          placeholder={`1-${totalPages}`}
          className="w-12 px-2 py-1.5 text-xs text-slate-700 bg-white border border-gray-200 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-slate-200"
        />
        <button
          onClick={handleJump}
          className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 rounded-lg transition-colors"
        >
          Go
        </button>
      </div>
    </div>
  );
}
