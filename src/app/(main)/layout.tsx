import AppShell from "@/components/AppShell";

/**
 * (main) Route Group 共享布局
 * 所有需要认证 + 侧栏的页面自动获得此布局
 * URL 不受 route group 影响（/entries 仍是 /entries）
 */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
