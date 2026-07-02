/**
 * 初始管理员种子脚本
 * 用法: npx tsx scripts/seed-admin.ts
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import "dotenv/config";

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME ?? "admin";
  const email = process.env.ADMIN_EMAIL ?? "admin@dict.local";
  const password = process.env.ADMIN_PASSWORD ?? "admin123456";

  // 检查是否已存在
  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
  });

  if (existing) {
    console.log(`管理员已存在: ${existing.username} (${existing.email})`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      username,
      email,
      passwordHash,
      role: "ADMIN",
    },
  });

  console.log(`管理员创建成功！`);
  console.log(`  用户名: ${user.username}`);
  console.log(`  邮箱:   ${user.email}`);
  console.log(`  密码:   ${password}`);
  console.log(`  角色:   ${user.role}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error("创建管理员失败:", e);
    prisma.$disconnect();
    process.exit(1);
  });
