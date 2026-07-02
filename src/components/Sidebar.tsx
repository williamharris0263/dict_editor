"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const ROLE_BADGE: Record<string, { label: string; color: string }> = {
  EDITOR: { label: "编辑", color: "bg-gray-100 text-slate-500" },
  SENIOR_EDITOR: { label: "高级编辑", color: "bg-blue-50 text-blue-600" },
  ADMIN: { label: "管理员", color: "bg-amber-50 text-amber-700" },
};

interface SidebarProps {
  collapsed: boolean;
}

export default function Sidebar({ collapsed }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, refresh, hasRole } = useAuth();

  // 修改密码弹窗
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refresh();
    router.push("/login");
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwdError("");
    setPwdSuccess(false);

    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdError("两次输入的新密码不一致");
      return;
    }

    setPwdLoading(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPwdSuccess(true);
        setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      } else {
        setPwdError(data.error ?? "修改失败");
      }
    } catch {
      setPwdError("网络错误");
    } finally {
      setPwdLoading(false);
    }
  };

  const w = collapsed ? "w-[56px]" : "w-[220px]";

  return (
    <>
      <aside
        className={`${w} min-h-screen bg-white border-r border-gray-100 flex flex-col flex-shrink-0 transition-all duration-200`}
      >
        {/* Logo 区域 */}
        <div className={`px-4 pt-8 pb-6 ${collapsed ? "text-center" : ""}`}>
          {collapsed ? (
            <h1 className="text-sm font-bold tracking-tight text-slate-600">
              词
            </h1>
          ) : (
            <>
              <h1 className="text-lg font-semibold tracking-tight text-slate-800">
                词典管理
              </h1>
              <p className="text-xs text-slate-400 mt-0.5 tracking-wide">
                DICTIONARY ADMIN
              </p>
            </>
          )}
        </div>

        {/* 用户信息 */}
        <div className={`px-4 pb-4 ${collapsed ? "text-center" : ""}`}>
          {loading ? (
            <div className="flex justify-center py-2">
              <div className="w-4 h-4 border-2 border-slate-200 border-t-slate-400 rounded-full animate-spin" />
            </div>
          ) : user ? (
            collapsed ? (
              <div className="text-xs font-medium text-slate-700 truncate">
                {user.username.charAt(0).toUpperCase()}
              </div>
            ) : (
              <div className="px-2 py-2 space-y-1">
                <div className="text-sm font-medium text-slate-700 truncate">
                  {user.username}
                </div>
                <span
                  className={`inline-block text-[10px] font-medium px-1.5 py-0.5 rounded-md ${
                    ROLE_BADGE[user.role]?.color ?? "bg-gray-100 text-slate-500"
                  }`}
                >
                  {ROLE_BADGE[user.role]?.label ?? user.role}
                </span>
              </div>
            )
          ) : null}
        </div>

        {/* 分隔线 */}
        <div className="border-t border-gray-50" />

        {/* 导航 */}
        <nav className={`flex-1 ${collapsed ? "px-1.5" : "px-3"} pt-3 space-y-0.5`}>
          <Link
            href="/entries"
            title={collapsed ? "高级查找和修改" : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              pathname.startsWith("/entries")
                ? "bg-slate-100 text-slate-800"
                : "text-slate-500 hover:text-slate-700 hover:bg-gray-50"
            } ${collapsed ? "justify-center" : ""}`}
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
            </svg>
            {!collapsed && <span>高级查找和修改</span>}
          </Link>

          {hasRole("ADMIN") && (
            <Link
              href="/admin/users"
              title={collapsed ? "用户管理" : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                pathname.startsWith("/admin")
                  ? "bg-slate-100 text-slate-800"
                  : "text-slate-500 hover:text-slate-700 hover:bg-gray-50"
              } ${collapsed ? "justify-center" : ""}`}
            >
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
              </svg>
              {!collapsed && <span>用户管理</span>}
            </Link>
          )}
        </nav>

        {/* 底部操作区 */}
        <div className={`border-t border-gray-50 ${collapsed ? "px-1.5" : "px-3"} py-2 space-y-0.5`}>
          {/* 修改密码 */}
          <button
            onClick={() => {
              setPwdForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
              setPwdError("");
              setPwdSuccess(false);
              setShowPwdModal(true);
            }}
            title="修改密码"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-slate-600 hover:bg-gray-50 transition-colors w-full ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
            </svg>
            {!collapsed && <span>修改密码</span>}
          </button>

          {/* 退出登录 */}
          <button
            onClick={handleLogout}
            title="退出登录"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors w-full ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
            </svg>
            {!collapsed && <span>退出登录</span>}
          </button>
        </div>
      </aside>

      {/* 修改密码弹窗 */}
      {showPwdModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
            onClick={() => setShowPwdModal(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
            <h3 className="text-base font-semibold text-slate-800 mb-4">
              修改密码
            </h3>

            {pwdSuccess ? (
              <div className="text-center py-4">
                <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-3">
                  <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-sm text-slate-600 mb-4">密码修改成功</p>
                <button
                  onClick={() => setShowPwdModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  关闭
                </button>
              </div>
            ) : (
              <form onSubmit={handleChangePassword}>
                {pwdError && (
                  <div className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2 mb-3">
                    {pwdError}
                  </div>
                )}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      当前密码
                    </label>
                    <input
                      type="password"
                      value={pwdForm.currentPassword}
                      onChange={(e) =>
                        setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))
                      }
                      autoFocus
                      className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      新密码
                    </label>
                    <input
                      type="password"
                      value={pwdForm.newPassword}
                      onChange={(e) =>
                        setPwdForm((p) => ({ ...p, newPassword: e.target.value }))
                      }
                      placeholder="至少 8 位，含字母/数字/符号中的至少两种"
                      className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 transition-all placeholder:text-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      确认新密码
                    </label>
                    <input
                      type="password"
                      value={pwdForm.confirmPassword}
                      onChange={(e) =>
                        setPwdForm((p) => ({
                          ...p,
                          confirmPassword: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 transition-all"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowPwdModal(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-colors"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={
                      pwdLoading ||
                      !pwdForm.currentPassword ||
                      !pwdForm.newPassword ||
                      !pwdForm.confirmPassword
                    }
                    className="px-4 py-2 text-sm font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-50"
                  >
                    {pwdLoading ? "修改中…" : "确认修改"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
