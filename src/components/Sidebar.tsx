"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-[220px] min-h-screen bg-white border-r border-gray-100 flex flex-col flex-shrink-0">
      {/* Logo 区域 */}
      <div className="px-6 pt-8 pb-6">
        <h1 className="text-lg font-semibold tracking-tight text-slate-800">
          词典管理
        </h1>
        <p className="text-xs text-slate-400 mt-0.5 tracking-wide">
          DICTIONARY ADMIN
        </p>
      </div>

      {/* 导航 */}
      <nav className="flex-1 px-3">
        <Link
          href="/entries"
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            pathname.startsWith("/entries")
              ? "bg-slate-100 text-slate-800"
              : "text-slate-500 hover:text-slate-700 hover:bg-gray-50"
          }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
          </svg>
          词条列表
        </Link>
      </nav>

      {/* 底部信息 */}
      <div className="px-6 py-4 border-t border-gray-50">
        <p className="text-[11px] text-slate-300 tracking-wide">
          POWERED BY VIBECODE
        </p>
      </div>
    </aside>
  );
}
