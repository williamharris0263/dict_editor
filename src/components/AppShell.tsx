"use client";

import Sidebar from "./Sidebar";
import { SidebarProvider, useSidebar } from "@/lib/sidebar-context";

function AppShellInner({ children }: { children: React.ReactNode }) {
  const { collapsed, toggle } = useSidebar();

  return (
    <div className="flex min-h-screen relative">
      {/* 修改点 1：加入 sticky top-0 h-screen，让侧栏固定在屏幕可见区域 */}
      <div className="flex-shrink-0 sticky top-0 h-screen">
        <Sidebar collapsed={collapsed} />
      </div>

      {/* 主内容区 */}
      <main className="flex-1 bg-gray-50 min-w-0 transition-all duration-200">
        {children}
      </main>

      {/* 修改点 2：将 absolute 改为 fixed，让按钮相对屏幕（而非文档）居中 */}
      <button
        onClick={toggle}
        title={collapsed ? "展开侧栏" : "收起侧栏"}
        className="fixed top-1/2 -translate-y-1/2 z-40
          w-5 h-10 flex items-center justify-center
          bg-white border border-gray-200 rounded-r-md
          text-slate-300 hover:text-slate-500 hover:border-gray-300
          shadow-sm transition-all duration-200"
        style={{ left: collapsed ? 56 : 220, marginLeft: -10 }}
      >
        <svg
          className={`w-3 h-3 transition-transform duration-200 ${collapsed ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppShellInner>{children}</AppShellInner>
    </SidebarProvider>
  );
}