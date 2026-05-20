import * as ExcelJS from "exceljs";
import {
  SupplierCostImportRow,
  SupplierParser,
  SupplierParserResult,
  buildHeaderIndex,
  cellText,
  getByHeader,
  money,
  normalizeHeader,
} from "./supplier-parser.interface";

export class MerchizeParser implements SupplierParser {
  supplierCode = "merchize";
  supplierName = "Merchize";

  parse(workbook: ExcelJS.Workbook): SupplierParserResult {
    const errors: string[] = [];
    const rows: SupplierCostImportRow[] = [];

    for (const worksheet of workbook.worksheets.filter((sheet) =>
      this.isSupportedSheet(sheet.name),
    )) {
      const headerRow = this.findHeaderRow(worksheet);
      if (!headerRow) continue;
      const headers = buildHeaderIndex(worksheet, headerRow);
      const requiresSkuVariant = this.isSkuVariantOnlySheet(worksheet.name);
      let currentProductTitle = "";
      let currentProductType = "";
      let currentCategory = "";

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
          cellText(
            getByHeader(row, headers, ["Product type", "Product type (Old)"]),
          ) || currentProductType;
        currentCategory =
          cellText(getByHeader(row, headers, ["Category"])) || currentCategory;

        const supplierSku = this.getSupplierSku(
          row,
          headers,
          requiresSkuVariant,
        );
        if (!supplierSku) continue;
        const baseCost = money(
          getByHeader(row, headers, [
            "Tier 1 (0-999)",
            "DTF Tier 1 (0-999)",
            "DTG Tier 1 (0-999)",
            "BASE COST ($)",
          ]),
        );
        if (baseCost <= 0) continue;

        rows.push({
          supplierSku,
          supplierName: this.supplierName,
          productType:
            currentProductType || currentCategory || currentProductTitle,
          size: cellText(
            getByHeader(row, headers, ["Variant", "Size", "Type"]),
          ),
          color: cellText(getByHeader(row, headers, ["Color"])),
          baseCost,
          shippingCost: money(
            getByHeader(row, headers, ["US shipping fee (1st item)"]),
          ),
          additionalShippingCost: money(
            getByHeader(row, headers, [
              "US additional shipping fee",
              "US Addition Shipping Fee",
            ]),
          ),
          currency: "USD",
          active: true,
          rawSource: {
            sheet: worksheet.name,
            rowNumber,
            productTitle: currentProductTitle,
            skuVariant: cellText(getByHeader(row, headers, ["SKU Variant"])),
            skuPrefix: cellText(
              getByHeader(row, headers, ["SKU prefix", "SKU"]),
            ),
            type: cellText(getByHeader(row, headers, ["Type"])),
            variant: cellText(getByHeader(row, headers, ["Variant"])),
          },
        });
      }
    }

    if (rows.length === 0)
      errors.push(
        "No Merchize rows parsed from US/VN sheets; check workbook structure",
      );
    return { rows, errors };
  }

  private isSupportedSheet(name: string): boolean {
    return ["us", "vn", "low-cost product list vn"].includes(
      normalizeHeader(name),
    );
  }

  private isSkuVariantOnlySheet(name: string): boolean {
    return normalizeHeader(name) === "low-cost product list vn";
  }

  private findHeaderRow(worksheet: ExcelJS.Worksheet): number | null {
    for (
      let rowNumber = 1;
      rowNumber <= Math.min(20, worksheet.rowCount);
      rowNumber += 1
    ) {
      const row = worksheet.getRow(rowNumber);
      const values = (row.values as ExcelJS.CellValue[]).map((value) =>
        normalizeHeader(cellText(value)),
      );
      const hasSku = values.some((value) =>
        ["sku", "sku+size", "sku prefix", "sku variant"].includes(value),
      );
      const hasBaseCost =
        values.includes(normalizeHeader("Tier 1 (0-999)")) ||
        values.includes(normalizeHeader("DTF Tier 1 (0-999)")) ||
        values.includes(normalizeHeader("DTG Tier 1 (0-999)"));
      if (hasSku && hasBaseCost) return rowNumber;
    }
    return null;
  }

  private getSupplierSku(
    row: ExcelJS.Row,
    headerIndex: Map<string, number>,
    requiresSkuVariant = false,
  ): string {
    const skuVariant = cellText(getByHeader(row, headerIndex, ["SKU Variant"]));
    if (skuVariant) return this.normalizeSku(skuVariant);
    if (requiresSkuVariant) return "";

    const explicitSkuWithSize = cellText(
      getByHeader(row, headerIndex, ["SKU+size", "SKU + size"]),
    );
    if (explicitSkuWithSize) return explicitSkuWithSize;

    const skuPrefix = cellText(
      getByHeader(row, headerIndex, ["SKU prefix", "SKU"]),
    );
    if (!skuPrefix) return "";

    const variant = cellText(getByHeader(row, headerIndex, ["Variant"]));
    const type = cellText(getByHeader(row, headerIndex, ["Type"]));
    const size = cellText(getByHeader(row, headerIndex, ["Size"]));
    const color = cellText(getByHeader(row, headerIndex, ["Color"]));
    const generatedVariant = this.buildGeneratedVariant({
      variant,
      type,
      size,
      color,
    });

    return this.normalizeSku(
      [skuPrefix, generatedVariant].filter(Boolean).join(" "),
    );
  }

  private buildGeneratedVariant(input: {
    variant: string;
    type: string;
    size: string;
    color: string;
  }): string {
    if (input.variant) return input.variant;

    if (input.type) {
      const typeParts = [input.type];
      if (input.size && !this.isDefaultSize(input.size))
        typeParts.push(input.size);
      return typeParts.join(" ");
    }

    if (input.size && input.color) return `${input.size}-${input.color}`;
    return input.size || input.color;
  }

  private isDefaultSize(size: string): boolean {
    return ["default", "one size", "onesize", "os"].includes(
      normalizeHeader(size),
    );
  }

  private normalizeSku(value: string): string {
    return value.replace(/\s+/g, " ").trim();
  }
}
