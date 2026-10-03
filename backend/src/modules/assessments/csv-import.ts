import { Readable } from "node:stream";
import ExcelJS from "exceljs";
import { AppError } from "../../lib/errors";
import { questionBodySchema, type QuestionBodyInput } from "./assessments.schema";

export interface CsvRowError {
  row: number;
  message: string;
}

export interface CsvImportResult {
  rows: QuestionBodyInput[];
  errors: CsvRowError[];
}

const OPTION_COLUMNS = [1, 2, 3, 4, 5, 6];

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object" && "text" in (value as Record<string, unknown>)) {
    // ExcelJS can return a rich-text/hyperlink object instead of a plain string.
    return String((value as { text: unknown }).text ?? "");
  }
  return String(value).trim();
}

/**
 * Expects a header row with (case-insensitive): text, option1..option6 (at
 * least option1/option2), correctIndex, explanation (optional). correctIndex
 * is 0-based against the *non-empty* options in that row.
 */
export async function parseQuestionsCsv(buffer: Buffer): Promise<CsvImportResult> {
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.csv.read(Readable.from(buffer));
  } catch {
    throw new AppError(400, "INVALID_CSV", "Could not read this file as CSV");
  }

  const sheet = workbook.worksheets[0];
  if (!sheet || sheet.rowCount === 0) {
    throw new AppError(400, "INVALID_CSV", "The CSV file is empty");
  }

  const headerCells = sheet.getRow(1).values as unknown[];
  const header = headerCells.map((h) => cellToString(h).toLowerCase());
  const colIndex = (name: string) => header.indexOf(name);

  const textCol = colIndex("text");
  const correctCol = colIndex("correctindex");
  if (textCol === -1 || correctCol === -1) {
    throw new AppError(400, "INVALID_CSV", "The CSV must have 'text' and 'correctIndex' columns");
  }
  const optionCols = OPTION_COLUMNS.map((n) => colIndex(`option${n}`)).filter((i) => i !== -1);
  if (optionCols.length < 2) {
    throw new AppError(400, "INVALID_CSV", "The CSV must have at least 'option1' and 'option2' columns");
  }
  const explanationCol = colIndex("explanation");

  const rows: QuestionBodyInput[] = [];
  const errors: CsvRowError[] = [];

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const values = row.values as unknown[];
    // `header` and `values` both keep ExcelJS's raw row.values indexing (slot 0
    // unused, slot 1 = column A), so colIndex's result indexes `values` directly.
    const cell = (idx: number) => (idx === -1 ? "" : cellToString(values[idx]));

    const text = cell(textCol);
    const options = optionCols.map(cell).filter((v) => v.length > 0);

    if (!text && options.length === 0) return; // fully blank row — skip silently

    if (!text) {
      errors.push({ row: rowNumber, message: "Missing question text" });
      return;
    }

    const rawCorrect = cell(correctCol);
    const correctIndex = Number(rawCorrect);
    if (rawCorrect === "" || Number.isNaN(correctIndex)) {
      errors.push({ row: rowNumber, message: "correctIndex must be a number" });
      return;
    }

    const explanationValue = explanationCol !== -1 ? cell(explanationCol) : "";

    const parsed = questionBodySchema.safeParse({
      text,
      options,
      correctIndex,
      explanation: explanationValue || undefined,
    });

    if (!parsed.success) {
      errors.push({ row: rowNumber, message: parsed.error.issues[0]?.message ?? "Invalid row" });
      return;
    }

    rows.push(parsed.data);
  });

  return { rows, errors };
}
