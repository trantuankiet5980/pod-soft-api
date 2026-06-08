import * as ExcelJS from "exceljs";
import { SupplierCostImportRow } from "../../suppliers/supplier-cost.service";

export type { SupplierCostImportRow };

export interface ImageExtract {
  rowNumber: number;
  buffer: Buffer;
  extension: string;
}

export interface SupplierParserResult {
  rows: SupplierCostImportRow[];
  errors: string[];
  images?: ImageExtract[];
}

export interface SupplierParser {
  supplierCode: string;
  supplierName: string;
  parse(workbook: ExcelJS.Workbook): SupplierParserResult;
}

export function cellText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object" && "text" in value) {
    const textValue = value.text;
    const richTextValue = textValue as {
      richText?: Array<{ text?: string }>;
    } | null;
    if (
      typeof textValue === "object" &&
      richTextValue?.richText &&
      Array.isArray(richTextValue.richText)
    ) {
      return richTextValue.richText
        .map((part) => part.text ?? "")
        .join("")
        .trim();
    }
    return String(textValue ?? "").trim();
  }
  if (
    typeof value === "object" &&
    "richText" in value &&
    Array.isArray(value.richText)
  ) {
    return value.richText
      .map((part) => part.text ?? "")
      .join("")
      .trim();
  }
  if (typeof value === "object" && "result" in value)
    return String(value.result ?? "").trim();
  return String(value).trim();
}

export function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^a-z0-9 +/_-]/g, "")
    .trim();
}

export function money(value: ExcelJS.CellValue): number {
  const text = cellText(value).replace(/\$/g, "").trim();
  const normalized =
    /^\d+,\d{1,2}$/.test(text) && !text.includes(".")
      ? text.replace(",", ".")
      : text.replace(/,/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function findHeaderRow(
  worksheet: ExcelJS.Worksheet,
  requiredHeaders: string[],
): number | null {
  for (
    let rowNumber = 1;
    rowNumber <= Math.min(20, worksheet.rowCount);
    rowNumber += 1
  ) {
    const row = worksheet.getRow(rowNumber);
    const values = row.values as ExcelJS.CellValue[];
    const normalized = values.map((value) => normalizeHeader(cellText(value)));
    const hasHeaders = requiredHeaders.every((header) =>
      normalized.includes(normalizeHeader(header)),
    );
    if (hasHeaders) return rowNumber;
  }
  return null;
}

export function buildHeaderIndex(
  worksheet: ExcelJS.Worksheet,
  headerRowNumber: number,
): Map<string, number> {
  const headerIndex = new Map<string, number>();
  worksheet.getRow(headerRowNumber).eachCell((cell, colNumber) => {
    const normalized = normalizeHeader(cellText(cell.value));
    if (normalized) headerIndex.set(normalized, colNumber);
  });
  return headerIndex;
}

export function getByHeader(
  row: ExcelJS.Row,
  headerIndex: Map<string, number>,
  candidates: string[],
): ExcelJS.CellValue {
  for (const candidate of candidates) {
    const colNumber = headerIndex.get(normalizeHeader(candidate));
    if (colNumber) return row.getCell(colNumber).value;
  }
  return null;
}

/**
 * Extract embedded images from a worksheet, filtering by the expected column.
 * @param workbook  The ExcelJS workbook (needed for media buffers)
 * @param worksheet The worksheet containing the images
 * @param imageCol  The 1-based column number where images are expected (e.g., 6 for column F)
 */
export function extractWorksheetImages(
  workbook: ExcelJS.Workbook,
  worksheet: ExcelJS.Worksheet,
  imageCol: number,
): ImageExtract[] {
  const results: ImageExtract[] = [];

  try {
    const images = worksheet.getImages();
    const media = (workbook.model as unknown as Record<string, unknown>).media as
      | Array<{ buffer: ArrayBuffer; extension?: string }>
      | undefined;
    if (!images?.length || !media) return results;

    for (const img of images) {
      const tl = img.range.tl;
      // tl.col is 0-based, imageCol is 1-based
      const col = Math.floor(typeof tl.col === "number" ? tl.col : 0) + 1;
      if (col !== imageCol) continue;

      const rowNumber = Math.floor(typeof tl.row === "number" ? tl.row : 0) + 1;
      const mediaItem = media[Number(img.imageId)];
      if (!mediaItem?.buffer) continue;

      results.push({
        rowNumber,
        buffer: Buffer.from(mediaItem.buffer),
        extension: mediaItem.extension || "png",
      });
    }
  } catch {
    // getImages() may fail on some Excel files; silently return empty
  }

  return results;
}
