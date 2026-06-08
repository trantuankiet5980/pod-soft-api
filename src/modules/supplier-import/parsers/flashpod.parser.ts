import * as ExcelJS from "exceljs";
import {
  SupplierCostImportRow,
  SupplierParser,
  SupplierParserResult,
  cellText,
  extractWorksheetImages,
  money,
} from "./supplier-parser.interface";

export class FlashpodParser implements SupplierParser {
  supplierCode = "flashpod";
  supplierName = "FlashPOD";

  parse(workbook: ExcelJS.Workbook): SupplierParserResult {
    const worksheet =
      workbook.getWorksheet("Price List") ?? workbook.worksheets[0];
    const errors: string[] = [];
    const rows: SupplierCostImportRow[] = [];
    let currentProductType = "";
    let currentProductName = "";

    for (let rowNumber = 4; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      currentProductType = cellText(row.getCell(2).value) || currentProductType;
      currentProductName = cellText(row.getCell(4).value) || currentProductName;
      const supplierSku = cellText(row.getCell(8).value);
      if (!supplierSku) continue;
      const baseCost =
        money(row.getCell(10).value) || money(row.getCell(9).value);
      if (supplierSku.toLowerCase().includes("style code") || baseCost <= 0)
        continue;

      rows.push({
        supplierSku,
        supplierName: this.supplierName,
        productType: currentProductName || currentProductType,
        size: cellText(row.getCell(7).value),
        baseCost,
        shippingCost: money(row.getCell(12).value),
        additionalShippingCost: money(row.getCell(13).value),
        currency: "USD",
        active: true,
        rawSource: { sheet: worksheet.name, rowNumber },
      });
    }

    // Extract embedded images from column F (column 6, 1-based)
    const images = extractWorksheetImages(workbook, worksheet, 6);

    return { rows, errors, images };
  }
}
