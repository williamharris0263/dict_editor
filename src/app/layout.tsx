import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "词典管理",
  description: "词典后台管理系统",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
