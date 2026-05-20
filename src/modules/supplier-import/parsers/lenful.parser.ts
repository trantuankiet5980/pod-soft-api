import * as ExcelJS from "exceljs";
import {
  SupplierCostImportRow,
  SupplierParser,
  SupplierParserResult,
  cellText,
  money,
} from "./supplier-parser.interface";

export class LenfulParser implements SupplierParser {
  supplierCode = "lenful";
  supplierName = "LENFUL";

  parse(workbook: ExcelJS.Workbook): SupplierParserResult {
    const worksheet = workbook.getWorksheet("US Non-Apparel");
    const rows: SupplierCostImportRow[] = [];
    const errors: string[] = [];

    if (!worksheet) {
      return { rows, errors: ["LENFUL US Non-Apparel sheet is missing"] };
    }

    for (let rowNumber = 5; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      const productName = cellText(row.getCell(1).value);
      const variant = cellText(row.getCell(2).value);
      const supplierSku = cellText(row.getCell(3).value);
      const size = cellText(row.getCell(4).value);
      const baseCost = money(row.getCell(5).value);

      if (!supplierSku || !productName || baseCost <= 0) continue;

      rows.push({
        supplierSku,
        supplierName: this.supplierName,
        productType: productName,
        color: variant,
        size,
        baseCost,
        shippingCost: money(row.getCell(10).value),
        additionalShippingCost: money(row.getCell(11).value),
        currency: "USD",
        active: true,
        rawSource: {
          sheet: worksheet.name,
          rowNumber,
          priceTier: "Price item column 1",
          shippingTier: "US Shipping (Standard)",
          productVariant: variant,
        },
      });
    }

    if (rows.length === 0)
      errors.push(
        "No LENFUL US Non-Apparel rows parsed; check workbook structure",
      );
    return { rows, errors };
  }
}
