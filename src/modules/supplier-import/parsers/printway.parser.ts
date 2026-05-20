import * as ExcelJS from "exceljs";
import {
  SupplierCostImportRow,
  SupplierParser,
  SupplierParserResult,
  buildHeaderIndex,
  cellText,
  findHeaderRow,
  getByHeader,
  money,
} from "./supplier-parser.interface";

export class PrintwayParser implements SupplierParser {
  supplierCode = "printway";
  supplierName = "Printway";

  parse(workbook: ExcelJS.Workbook): SupplierParserResult {
    const errors: string[] = [];
    const rows: SupplierCostImportRow[] = [];

    for (const worksheet of workbook.worksheets) {
      const headerRow = findHeaderRow(worksheet, ["SKU"]);
      if (!headerRow) continue;
      const headers = buildHeaderIndex(worksheet, headerRow);

      for (
        let rowNumber = headerRow + 1;
        rowNumber <= worksheet.rowCount;
        rowNumber += 1
      ) {
        const row = worksheet.getRow(rowNumber);
        const supplierSku = cellText(getByHeader(row, headers, ["SKU"]));
        if (!supplierSku) continue;
        const baseCost = money(
          getByHeader(row, headers, ["TITANIUM NEW", "TITANIUM"]),
        );
        if (baseCost <= 0) continue;

        rows.push({
          supplierSku,
          supplierName: this.supplierName,
          productType: cellText(
            getByHeader(row, headers, ["ProductName", "Product Name"]),
          ),
          size: cellText(getByHeader(row, headers, ["Variant"])),
          baseCost,
          shippingCost: money(
            getByHeader(row, headers, ["Shipping fee new", "US Standard"]),
          ),
          additionalShippingCost: money(
            getByHeader(row, headers, ["Additional fee"]),
          ),
          currency: "USD",
          active: true,
          rawSource: { sheet: worksheet.name, rowNumber },
        });
      }
    }

    if (rows.length === 0)
      errors.push("No Printway rows parsed; check workbook structure");
    return { rows, errors };
  }
}
