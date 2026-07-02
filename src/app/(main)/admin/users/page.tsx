"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";

interface UserItem {
  id: number;
  username: string;
  email: string;
  role: "EDITOR" | "SENIOR_EDITOR" | "ADMIN";
  createdAt: string;
}

const ROLE_OPTIONS = [
  { value: "EDITOR", label: "普通编辑" },
  { value: "SENIOR_EDITOR", label: "高级编辑" },
  { value: "ADMIN", label: "管理员" },
];

const ROLE_BADGE: Record<string, string> = {
  EDITOR: "bg-gray-100 text-slate-500",
  SENIOR_EDITOR: "bg-blue-50 text-blue-600",
  ADMIN: "bg-amber-50 text-amber-700",
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 添加用户弹窗
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({
    username: "",
    email: "",
    password: "",
    role: "EDITOR",
  });
  const [addError, setAddError] = useState("");
  const [addLoading, setAddLoading] = useState(false);

  // 重置密码弹窗
  const [resetTarget, setResetTarget] = useState<UserItem | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  // 删除确认
  const [deleteTarget, setDeleteTarget] = useState<UserItem | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      setError("");
      const res = await fetch("/api/admin/users");
      if (res.ok) {
        setUsers(await res.json());
      } else {
        setError("加载用户列表失败");
      }
    } catch {
      setError("网络错误");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // 修改角色
  const handleRoleChange = async (userId: number, newRole: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId ? { ...u, role: newRole as UserItem["role"] } : u
          )
        );
      }
    } catch {
      // silent
    }
  };

  // 添加用户
  const handleAdd = async () => {
    setAddError("");
    setAddLoading(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });
      if (res.ok) {
        const newUser = await res.json();
        setUsers((prev) => [...prev, newUser]);
        setShowAdd(false);
        setAddForm({ username: "", email: "", password: "", role: "EDITOR" });
      } else {
        const data = await res.json();
        setAddError(data.error ?? "创建失败");
      }
    } catch {
      setAddError("网络错误");
    } finally {
      setAddLoading(false);
    }
  };

  // 重置密码
  const handleResetPassword = async () => {
    if (!resetTarget) return;
    setResetLoading(true);
    try {
      const res = await fetch(
        `/api/admin/users/${resetTarget.id}/reset-password`,
        { method: "POST" }
      );
      if (res.ok) {
        const data = await res.json();
        setResetPassword(data.password);
      }
    } catch {
      // silent
    } finally {
      setResetLoading(false);
    }
  };

  // 删除用户
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
        setDeleteTarget(null);
      }
    } catch {
      // silent
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="max-w-[64rem] mx-auto px-8 py-8">
        {/* 标题 */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-slate-800 tracking-tight">
              用户管理
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">
              共 {users.length} 个用户
            </p>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
          >
            添加用户
          </button>
        </div>

        {/* 用户列表 */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-5 h-5 border-2 border-slate-200 border-t-slate-400 rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <p className="text-sm mb-3">{error}</p>
            <button
              onClick={fetchUsers}
              className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 border border-gray-200 rounded-lg"
            >
              重试
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <p className="text-sm">暂无用户</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 text-xs font-medium text-slate-400 uppercase tracking-wider">
                  <th className="text-left py-3 px-5 w-16">ID</th>
                  <th className="text-left py-3 px-5">用户名</th>
                  <th className="text-left py-3 px-5">邮箱</th>
                  <th className="text-left py-3 px-5">角色</th>
                  <th className="text-left py-3 px-5">创建时间</th>
                  <th className="text-right py-3 px-5 w-36">操作</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr
                    key={u.id}
                    className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors"
                  >
                    <td className="py-3 px-5 text-sm text-slate-400 font-mono">
                      {u.id}
                    </td>
                    <td className="py-3 px-5 text-sm text-slate-700 font-medium">
                      {u.username}
                      {currentUser?.id === u.id && (
                        <span className="ml-1.5 text-[10px] text-slate-400">
                          (我)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-sm text-slate-500">
                      {u.email}
                    </td>
                    <td className="py-3 px-5">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className={`text-xs font-medium px-2 py-1 rounded-md border-none outline-none cursor-pointer ${ROLE_BADGE[u.role]}`}
                      >
                        {ROLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-5 text-sm text-slate-400">
                      {new Date(u.createdAt).toLocaleDateString("zh-CN")}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            setResetTarget(u);
                            setResetPassword("");
                          }}
                          className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-600 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          重置密码
                        </button>
                        <button
                          onClick={() => setDeleteTarget(u)}
                          className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 添加用户弹窗 */}
        {showAdd && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
              onClick={() => setShowAdd(false)}
            />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
              <h3 className="text-base font-semibold text-slate-800 mb-4">
                添加用户
              </h3>
              {addError && (
                <div className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2 mb-3">
                  {addError}
                </div>
              )}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    用户名
                  </label>
                  <input
                    type="text"
                    value={addForm.username}
                    onChange={(e) =>
                      setAddForm((p) => ({ ...p, username: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    邮箱
                  </label>
                  <input
                    type="email"
                    value={addForm.email}
                    onChange={(e) =>
                      setAddForm((p) => ({ ...p, email: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    密码
                  </label>
                  <input
                    type="text"
                    value={addForm.password}
                    onChange={(e) =>
                      setAddForm((p) => ({ ...p, password: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    角色
                  </label>
                  <select
                    value={addForm.role}
                    onChange={(e) =>
                      setAddForm((p) => ({ ...p, role: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 transition-all"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleAdd}
                  disabled={
                    addLoading ||
                    !addForm.username.trim() ||
                    !addForm.email.trim() ||
                    !addForm.password
                  }
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-50"
                >
                  {addLoading ? "创建中…" : "创建"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 重置密码弹窗 */}
        {resetTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
              onClick={() => setResetTarget(null)}
            />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
              <h3 className="text-base font-semibold text-slate-800 mb-2">
                重置密码
              </h3>
              <p className="text-sm text-slate-500 mb-4">
                为「{resetTarget.username}
                」生成新的随机密码，旧密码将立即失效。
              </p>

              {resetPassword ? (
                <div className="bg-green-50 rounded-xl p-4 mb-4">
                  <p className="text-xs text-slate-500 mb-2">新密码（请复制保存）</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-sm font-mono text-slate-800 bg-white rounded-lg px-3 py-2 border border-gray-100 select-all">
                      {resetPassword}
                    </code>
                    <button
                      onClick={() =>
                        navigator.clipboard.writeText(resetPassword)
                      }
                      className="shrink-0 px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-700 border border-gray-200 rounded-lg transition-colors"
                    >
                      复制
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={handleResetPassword}
                  disabled={resetLoading}
                  className="w-full py-2.5 text-sm font-medium text-white bg-amber-500 hover:bg-amber-600 rounded-xl transition-colors disabled:opacity-50 mb-4"
                >
                  {resetLoading ? "生成中…" : "生成新密码"}
                </button>
              )}

              <div className="flex justify-end">
                <button
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 删除确认弹窗 */}
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
              onClick={() => setDeleteTarget(null)}
            />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6">
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center mb-4">
                <svg
                  className="w-5 h-5 text-red-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
                  />
                </svg>
              </div>
              <h2 className="text-base font-semibold text-slate-800 mb-1">
                确认删除用户
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                确定要删除用户「{deleteTarget.username}
                」吗？此操作不可撤销。
              </p>
              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleteLoading}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-500 hover:bg-red-600 rounded-xl transition-colors disabled:opacity-50"
                >
                  {deleteLoading ? "删除中…" : "确认删除"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
  );
}
