import * as ExcelJS from "exceljs";
import {
  SupplierCostImportRow,
  SupplierParser,
  SupplierParserResult,
  cellText,
  extractWorksheetImages,
  money,
} from "./supplier-parser.interface";

export class ZootpopParser implements SupplierParser {
  supplierCode = "zootpop";
  supplierName = "Zootpop";

  parse(workbook: ExcelJS.Workbook): SupplierParserResult {
    const worksheet =
      workbook.getWorksheet("Catalog tổng") ?? workbook.worksheets[0];
    const errors: string[] = [];
    const rows: SupplierCostImportRow[] = [];
    let currentProductName = "";
    let currentType = "";

    for (let rowNumber = 3; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      currentProductName = cellText(row.getCell(1).value) || currentProductName;
      currentType = cellText(row.getCell(3).value) || currentType;
      const supplierSku = cellText(row.getCell(6).value);
      if (!supplierSku) continue;

      rows.push({
        supplierSku,
        supplierName: this.supplierName,
        productType: currentProductName || currentType,
        size: cellText(row.getCell(5).value),
        baseCost: money(row.getCell(8).value) || money(row.getCell(7).value),
        shippingCost: money(row.getCell(9).value),
        additionalShippingCost: money(row.getCell(10).value),
        currency: "USD",
        active: true,
        rawSource: { sheet: worksheet.name, rowNumber, type: currentType },
      });
    }

    if (rows.length === 0)
      errors.push("No Zootpop rows parsed; check workbook structure");

    // Extract embedded images from column B (column 2, 1-based)
    const images = extractWorksheetImages(workbook, worksheet, 2);

    return { rows, errors, images };
  }
}
