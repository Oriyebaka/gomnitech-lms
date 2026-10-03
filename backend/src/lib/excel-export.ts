import ExcelJS from "exceljs";
import type { Response } from "express";

export interface ExcelColumn<T> {
  header: string;
  width?: number;
  value: (row: T) => string | number | Date | null;
}

/** Builds a single-sheet workbook from columns + rows and streams it as a download. */
export async function sendExcel<T>(
  res: Response,
  filename: string,
  sheetName: string,
  columns: ExcelColumn<T>[],
  rows: T[]
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);

  sheet.columns = columns.map((c) => ({ header: c.header, width: c.width ?? 22 }));
  sheet.getRow(1).font = { bold: true };

  for (const row of rows) {
    sheet.addRow(columns.map((c) => c.value(row)));
  }

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  await workbook.xlsx.write(res);
  res.end();
}
