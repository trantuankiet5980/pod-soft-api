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

export class SwiftpodParser implements SupplierParser {
  supplierCode = "swiftpod";
  supplierName = "SwiftPOD";

  parse(workbook: ExcelJS.Workbook): SupplierParserResult {
    const errors: string[] = [];
    const rows: SupplierCostImportRow[] = [];
    const apparelShipping = this.readApparelShipping(workbook);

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
        const baseCost = money(
          getByHeader(row, headers, ["Blank+Print", "Blank Price"]),
        );
        if (!supplierSku || baseCost <= 0) continue;
        const productType = cellText(
          getByHeader(row, headers, ["Product Name", "ProductName"]),
        );
        const shippingGroup = this.classifyApparelShippingGroup(productType);
        const shipping = apparelShipping.get(shippingGroup) ?? {
          first: 0,
          additional: 0,
        };

        rows.push({
          supplierSku,
          supplierName: this.supplierName,
          productType,
          color: cellText(getByHeader(row, headers, ["Color"])),
          size: cellText(getByHeader(row, headers, ["Size"])),
          baseCost,
          shippingCost: shipping.first,
          additionalShippingCost: shipping.additional,
          currency: "USD",
          active: true,
          rawSource: { sheet: worksheet.name, rowNumber, shippingGroup },
        });
      }
    }

    if (rows.length === 0)
      errors.push("No SwiftPOD rows parsed; check workbook structure");
    return { rows, errors };
  }

  private readApparelShipping(
    workbook: ExcelJS.Workbook,
  ): Map<string, { first: number; additional: number }> {
    const shipping = new Map<string, { first: number; additional: number }>();
    const worksheet = workbook.getWorksheet("Shipping");
    if (!worksheet) return shipping;

    let currentGroup = "";
    for (let rowNumber = 1; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      const firstCell = cellText(row.getCell(1).value);
      if (firstCell === "Tees" || firstCell === "Fleece") {
        currentGroup = firstCell;
        continue;
      }

      if (currentGroup && firstCell === "US Standard") {
        shipping.set(currentGroup, {
          first: money(row.getCell(2).value),
          additional: money(row.getCell(3).value),
        });
      }
    }

    return shipping;
  }

  private classifyApparelShippingGroup(productType: string): "Tees" | "Fleece" {
    const normalized = productType.replace(/[\s-]+/g, "").toUpperCase();
    if (
      normalized.includes("SWEATSHIRT") ||
      normalized.includes("HOODIE") ||
      normalized.includes("FLEECE") ||
      normalized.includes("LONGSLEEVE") ||
      normalized.includes("LONGSLEEVET")
    ) {
      return "Fleece";
    }
    return "Tees";
  }
}
