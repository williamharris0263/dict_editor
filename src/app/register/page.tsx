"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password, confirmPassword }),
      });

      if (res.ok) {
        await refresh();
        router.push("/entries");
      } else {
        const data = await res.json();
        setError(data.error ?? "注册失败");
      }
    } catch {
      setError("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        {/* 标题 */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-slate-800 tracking-tight">
            创建账号
          </h1>
          <p className="text-sm text-slate-400 mt-1">注册后可浏览和管理词条</p>
        </div>

        {/* 注册卡片 */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4"
        >
          {error && (
            <div className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
              用户名
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="请输入用户名"
              autoFocus
              className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
              邮箱
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="请输入邮箱"
              className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
              密码
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 6 个字符"
              className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5 uppercase tracking-wider">
              确认密码
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="请再次输入密码"
              className="w-full px-3 py-2 text-sm text-slate-700 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-200 focus:border-transparent transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={
              loading ||
              !username.trim() ||
              !email.trim() ||
              !password ||
              !confirmPassword
            }
            className="w-full py-2.5 text-sm font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors disabled:opacity-50"
          >
            {loading ? "注册中…" : "注册"}
          </button>

          <p className="text-center text-xs text-slate-400">
            已有账号？{" "}
            <a
              href="/login"
              className="text-slate-600 hover:text-slate-800 font-medium"
            >
              登录
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}
