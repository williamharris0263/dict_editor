/**
 * Excel → MySQL 数据导入脚本
 * 读取"AI词条-修改4.xlsx"，按行顺序导入 DictionaryEntry 表
 */
import { PrismaClient } from "@prisma/client";
import * as XLSX from "xlsx";
import * as path from "path";
import "dotenv/config";

const prisma = new PrismaClient();

/** Excel 每一行期望的原始字段 */
interface ExcelRow {
  eId: string;
  hw: string;
  pos: string;
  se2Id: string;
  sjTxt: string;
  l: string;
  df: string;
  AI: string;
}

async function main() {
  const excelPath = path.resolve(
    process.env.EXCEL_FILE_PATH ?? "./AI词条-修改4.xlsx"
  );
  // 清空旧数据
  console.log("清空旧数据...");
  const deleted = await prisma.dictionaryEntry.deleteMany();
  console.log(`已删除 ${deleted.count} 条旧记录`);

  console.log(`读取 Excel 文件: ${excelPath}`);

  const workbook = XLSX.readFile(excelPath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  // 将 sheet 转为 JSON，每行一个对象
  const rows: ExcelRow[] = XLSX.utils.sheet_to_json<ExcelRow>(sheet);

  console.log(`共读取到 ${rows.length} 行数据，开始导入...`);

  let imported = 0;
  let skipped = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const sortOrder = i + 1; // 严格按原始顺序递增

    try {
      await prisma.dictionaryEntry.create({
        data: {
          eId: String(row.eId ?? ""),
          hw: String(row.hw ?? ""),
          pos: String(row.pos ?? ""),
          se2Id: String(row.se2Id ?? ""),
          sjTxt: String(row.sjTxt ?? ""),
          l: String(row.l ?? ""),
          df: String(row.df ?? ""),
          AI: String(row.AI ?? ""),
          sort_order: sortOrder,
        },
      });
      imported++;
      if (imported % 100 === 0) {
        console.log(`已导入 ${imported}/${rows.length} 条...`);
      }
    } catch (err) {
      skipped++;
      console.error(`第 ${sortOrder} 行导入失败:`, (err as Error).message);
    }
  }

  console.log(`\n导入完成！成功: ${imported}, 失败: ${skipped}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error("导入过程发生错误:", e);
    prisma.$disconnect();
    process.exit(1);
  });
