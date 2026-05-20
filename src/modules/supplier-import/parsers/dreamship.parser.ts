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

export class DreamshipParser implements SupplierParser {
  supplierCode = "dreamship";
  supplierName = "Dreamship";

  parse(workbook: ExcelJS.Workbook): SupplierParserResult {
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
