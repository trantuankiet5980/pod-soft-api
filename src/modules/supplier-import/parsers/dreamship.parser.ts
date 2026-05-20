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
  normalizeHeader,
} from "./supplier-parser.interface";

export class DreamshipParser implements SupplierParser {
  supplierCode = "dreamship";
  supplierName = "Dreamship";

  parse(workbook: ExcelJS.Workbook): SupplierParserResult {
    const variantRows = this.parseItemVariantRows(workbook);
    if (variantRows.rows.length > 0 || variantRows.errors.length > 0)
      return variantRows;

    const newFormatRows = this.parseNewPriceList(workbook);
    if (newFormatRows.rows.length > 0 || newFormatRows.errors.length > 0)
      return newFormatRows;

    const worksheet =
      workbook.getWorksheet("Item Variants") ?? workbook.worksheets[0];
    const errors: string[] = [];
    const rows: SupplierCostImportRow[] = [];
    const headerRow = findHeaderRow(worksheet, [
      "Item Varriant ID",
      "plus_cost",
    ]);
    if (!headerRow)
      return {
        rows,
        errors: ["Cannot find Dreamship Item Variants header row"],
      };

    const headers = buildHeaderIndex(worksheet, headerRow);
    for (
      let rowNumber = headerRow + 1;
      rowNumber <= worksheet.rowCount;
      rowNumber += 1
    ) {
      const row = worksheet.getRow(rowNumber);
      const supplierSku = cellText(
        getByHeader(row, headers, ["Item Varriant ID", "Item Variant ID"]),
      );
      if (!supplierSku) continue;

      rows.push({
        supplierSku,
        supplierName: this.supplierName,
        productType: cellText(getByHeader(row, headers, ["Product Name"])),
        color: cellText(getByHeader(row, headers, ["color"])),
        size: cellText(getByHeader(row, headers, ["size"])),
        baseCost: money(getByHeader(row, headers, ["plus_cost"])),
        shippingCost: 0,
        currency: "USD",
        active: true,
        rawSource: { sheet: worksheet.name, rowNumber },
      });
    }

    return { rows, errors };
  }

  private parseItemVariantRows(
    workbook: ExcelJS.Workbook,
  ): SupplierParserResult {
    const worksheet =
      workbook.getWorksheet("Item Variants New") ??
      workbook.getWorksheet("Item Variants");
    const errors: string[] = [];
    const rows: SupplierCostImportRow[] = [];
    if (!worksheet) return { rows, errors };

    const headerRow = this.findItemVariantHeaderRow(worksheet);
    if (!headerRow) return { rows, errors };

    const headers = buildHeaderIndex(worksheet, headerRow);
    for (
      let rowNumber = headerRow + 1;
      rowNumber <= worksheet.rowCount;
      rowNumber += 1
    ) {
      const row = worksheet.getRow(rowNumber);
      const supplierSku = cellText(
        getByHeader(row, headers, [
          "Item Varriant ID (SKU)",
          "Item Variant ID (SKU)",
          "Item Varriant ID",
          "Item Variant ID",
        ]),
      );
      const baseCost = money(
        getByHeader(row, headers, ["basic_cost", "Basic Cost", "Basic"]),
      );
      if (!supplierSku || baseCost <= 0) continue;

      rows.push({
        supplierSku,
        supplierName: this.supplierName,
        productType: cellText(
          getByHeader(row, headers, ["item_name", "Product Name"]),
        ),
        color: cellText(getByHeader(row, headers, ["color"])),
        size: cellText(getByHeader(row, headers, ["size"])),
        baseCost,
        shippingCost: money(
          getByHeader(row, headers, [
            "Shipping fee (Economy)",
            "Shipping fee Economy",
            "Economy",
          ]),
        ),
        additionalShippingCost: 0,
        currency: "USD",
        active: true,
        rawSource: {
          sheet: worksheet.name,
          rowNumber,
          itemId: cellText(getByHeader(row, headers, ["item_id"])),
          availability: cellText(getByHeader(row, headers, ["availability"])),
          costTier: "basic_cost",
          shippingTier: "Shipping fee (Economy)",
          plusCost: money(
            getByHeader(row, headers, ["plus_cost", "Plus Cost"]),
          ),
        },
      });
    }

    return { rows, errors };
  }

  private findItemVariantHeaderRow(
    worksheet: ExcelJS.Worksheet,
  ): number | null {
    for (
      let rowNumber = 1;
      rowNumber <= Math.min(20, worksheet.rowCount);
      rowNumber += 1
    ) {
      const row = worksheet.getRow(rowNumber);
      const headers = (row.values as ExcelJS.CellValue[]).map((value) =>
        normalizeHeader(cellText(value)),
      );
      const hasSku = headers.some(
        (header) =>
          header.includes("item varriant id") ||
          header.includes("item variant id"),
      );
      const hasBasicCost =
        headers.includes("basic_cost") || headers.includes("basic cost");
      if (hasSku && hasBasicCost) return rowNumber;
    }
    return null;
  }

  private parseNewPriceList(workbook: ExcelJS.Workbook): SupplierParserResult {
    const rows: SupplierCostImportRow[] = [];
    const errors: string[] = [];
    const worksheets = workbook.worksheets.filter((worksheet) => {
      return (
        !worksheet.name.toLowerCase().includes("thông tin") &&
        !worksheet.name.toLowerCase().startsWith("copy of")
      );
    });

    for (const worksheet of worksheets) {
      const headerRow = findHeaderRow(worksheet, ["Name", "Basic"]);
      if (!headerRow) continue;
      const headers = buildHeaderIndex(worksheet, headerRow);
      let currentName = "";
      let currentBrand = "";

      for (
        let rowNumber = headerRow + 1;
        rowNumber <= worksheet.rowCount;
        rowNumber += 1
      ) {
        const row = worksheet.getRow(rowNumber);
        currentName =
          this.cleanName(cellText(getByHeader(row, headers, ["Name"]))) ||
          currentName;
        currentBrand =
          cellText(getByHeader(row, headers, ["Brand"])) || currentBrand;
        const size = cellText(getByHeader(row, headers, ["Size"]));
        const baseCost = money(getByHeader(row, headers, ["Basic"]));
        if (!currentName || baseCost <= 0) continue;

        const supplierSku = this.buildDreamshipSku(
          currentName,
          currentBrand,
          size,
        );
        rows.push({
          supplierSku,
          supplierName: this.supplierName,
          productType: currentName,
          size,
          baseCost,
          shippingCost: money(getByHeader(row, headers, ["Economy"])),
          additionalShippingCost: money(
            getByHeader(row, headers, ["Economy Additional"]),
          ),
          currency: "USD",
          active: true,
          rawSource: {
            sheet: worksheet.name,
            rowNumber,
            brand: currentBrand,
            costTier: "Basic",
            shippingTier: "Economy",
          },
        });
      }
    }

    return { rows, errors };
  }

  private buildDreamshipSku(name: string, brand: string, size: string): string {
    return [this.supplierName, name, brand, size]
      .filter(Boolean)
      .join("-")
      .replace(/\s+/g, "_")
      .toUpperCase();
  }

  private cleanName(value: string): string {
    return (
      value
        .split("\n")
        .map((part) => part.trim())
        .filter(Boolean)[0] ?? ""
    );
  }
}
