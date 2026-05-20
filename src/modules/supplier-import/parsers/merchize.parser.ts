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

export class MerchizeParser implements SupplierParser {
  supplierCode = "merchize";
  supplierName = "Merchize";

  parse(workbook: ExcelJS.Workbook): SupplierParserResult {
    const errors: string[] = [];
    const rows: SupplierCostImportRow[] = [];

    for (const worksheet of workbook.worksheets) {
      const headerRow = findHeaderRow(worksheet, ["SKU"]);
      if (!headerRow) continue;
      const headers = buildHeaderIndex(worksheet, headerRow);
      let currentProductTitle = "";
      let currentProductType = "";

      for (
        let rowNumber = headerRow + 1;
        rowNumber <= worksheet.rowCount;
        rowNumber += 1
      ) {
        const row = worksheet.getRow(rowNumber);
        currentProductTitle =
          cellText(getByHeader(row, headers, ["Product Title"])) ||
          currentProductTitle;
        currentProductType =
          cellText(getByHeader(row, headers, ["Product type"])) ||
          currentProductType;
        const supplierSku = this.getSkuWithSize(row, headers);
        if (!supplierSku) continue;
        const baseCost = money(
          getByHeader(row, headers, ["Tier 1 (0-999)", "BASE COST ($)"]),
        );
        if (baseCost <= 0) continue;

        rows.push({
          supplierSku,
          supplierName: this.supplierName,
          productType: currentProductType || currentProductTitle,
          size: cellText(getByHeader(row, headers, ["Variant"])),
          baseCost,
          shippingCost: money(
            getByHeader(row, headers, ["US shipping fee (1st item)"]),
          ),
          additionalShippingCost: money(
            getByHeader(row, headers, ["US additional shipping fee"]),
          ),
          currency: "USD",
          active: true,
          rawSource: {
            sheet: worksheet.name,
            rowNumber,
            productTitle: currentProductTitle,
          },
        });
      }
    }

    if (rows.length === 0)
      errors.push("No Merchize rows parsed; check workbook structure");
    return { rows, errors };
  }

  private getSkuWithSize(
    row: ExcelJS.Row,
    headerIndex: Map<string, number>,
  ): string {
    const explicitSkuWithSize = cellText(
      getByHeader(row, headerIndex, ["SKU+size"]),
    );
    if (explicitSkuWithSize) return explicitSkuWithSize;

    const skuColumn = headerIndex.get("sku");
    if (skuColumn && skuColumn > 1) {
      const leftValue = cellText(row.getCell(skuColumn - 1).value);
      const plainSku = cellText(row.getCell(skuColumn).value);
      if (leftValue && leftValue !== plainSku) return leftValue;
      return plainSku;
    }

    return cellText(getByHeader(row, headerIndex, ["SKU"]));
  }
}
