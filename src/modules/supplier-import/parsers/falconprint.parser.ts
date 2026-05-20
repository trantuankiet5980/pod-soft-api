import * as ExcelJS from "exceljs";
import {
  SupplierCostImportRow,
  SupplierParser,
  SupplierParserResult,
  cellText,
  money,
  normalizeHeader,
} from "./supplier-parser.interface";

interface FalconLayout {
  skuCol: number;
  productCol: number;
  sizeCol?: number;
  firstCol: number;
  additionalCol?: number;
  labelCol?: number;
}

export class FalconprintParser implements SupplierParser {
  supplierCode = "falconprint";
  supplierName = "FalconPrint-Fulfillment";

  parse(workbook: ExcelJS.Workbook): SupplierParserResult {
    const rows: SupplierCostImportRow[] = [];
    const errors: string[] = [];
    const seen = new Set<string>();

    for (const worksheet of workbook.worksheets) {
      if (worksheet.name.toLowerCase().includes("notice")) continue;

      const layout = this.detectLayout(worksheet);
      if (!layout) continue;

      let currentProductName = "";
      for (let rowNumber = 5; rowNumber <= worksheet.rowCount; rowNumber += 1) {
        const row = worksheet.getRow(rowNumber);
        const supplierSku = cellText(row.getCell(layout.skuCol).value);
        if (!supplierSku || this.isHeaderLike(supplierSku)) continue;

        currentProductName =
          cellText(row.getCell(layout.productCol).value) || currentProductName;
        const firstTotal = money(row.getCell(layout.firstCol).value);
        if (!currentProductName || firstTotal <= 0) continue;

        const additionalTotal = layout.additionalCol
          ? money(row.getCell(layout.additionalCol).value)
          : 0;
        const labelCost = layout.labelCol
          ? money(row.getCell(layout.labelCol).value)
          : 0;
        const normalizedCosts = this.normalizeIncludedShippingCost(
          firstTotal,
          additionalTotal,
          labelCost,
        );
        const size = layout.sizeCol
          ? cellText(row.getCell(layout.sizeCol).value)
          : "";
        const key = [supplierSku, currentProductName, size]
          .map((value) => value.toLowerCase())
          .join("|");
        if (seen.has(key)) continue;
        seen.add(key);

        rows.push({
          supplierSku,
          supplierName: this.supplierName,
          productType: currentProductName,
          size,
          baseCost: normalizedCosts.baseCost,
          shippingCost: normalizedCosts.shippingCost,
          additionalShippingCost: normalizedCosts.additionalShippingCost,
          currency: "USD",
          active: true,
          rawSource: {
            sheet: worksheet.name,
            rowNumber,
            pricingModel: normalizedCosts.pricingModel,
            firstTotal,
            additionalTotal,
            labelCost,
          },
        });
      }
    }

    if (rows.length === 0)
      errors.push(
        "No FalconPrint-Fulfillment rows parsed; check workbook structure",
      );
    return { rows, errors };
  }

  private detectLayout(worksheet: ExcelJS.Worksheet): FalconLayout | null {
    const skuCol = this.findColumn(worksheet, ["sku"]);
    if (!skuCol) return null;

    const productCol =
      this.findColumn(worksheet, ["product name", "product", "mug"]) ?? 1;
    const sizeCol = this.findColumn(worksheet, [
      "product size",
      "product size color",
      "product size colors",
      "product sizecolor",
      "product size colors",
      "size details",
      "size",
    ]);
    const firstCol = this.findFirstUsCostColumn(worksheet);
    if (!firstCol) return null;

    return {
      skuCol,
      productCol,
      sizeCol,
      firstCol,
      additionalCol: this.findAdditionalUsCostColumn(worksheet, firstCol),
      labelCol: this.findLabelCostColumn(worksheet),
    };
  }

  private findColumn(
    worksheet: ExcelJS.Worksheet,
    candidates: string[],
  ): number | undefined {
    for (
      let rowNumber = 1;
      rowNumber <= Math.min(4, worksheet.rowCount);
      rowNumber += 1
    ) {
      const row = worksheet.getRow(rowNumber);
      for (
        let colNumber = 1;
        colNumber <= worksheet.columnCount;
        colNumber += 1
      ) {
        const normalized = normalizeHeader(
          cellText(row.getCell(colNumber).value),
        );
        if (
          candidates.some(
            (candidate) => normalized === normalizeHeader(candidate),
          )
        )
          return colNumber;
      }
    }
    return undefined;
  }

  private findFirstUsCostColumn(
    worksheet: ExcelJS.Worksheet,
  ): number | undefined {
    const candidates: Array<{ col: number; priority: number }> = [];

    for (
      let colNumber = 1;
      colNumber <= worksheet.columnCount;
      colNumber += 1
    ) {
      const headers = this.columnHeaders(worksheet, colNumber);
      if (!this.isUsPriceColumn(headers)) continue;

      const joined = headers.join(" ");
      if (joined.includes("discounted price"))
        candidates.push({ col: colNumber, priority: 0 });
      else if (/(base ?cost|total|first\b)/.test(joined))
        candidates.push({ col: colNumber, priority: 1 });
      else if (/(previous price|product price)/.test(joined))
        candidates.push({ col: colNumber, priority: 2 });
    }

    return candidates.sort(
      (left, right) => left.priority - right.priority || left.col - right.col,
    )[0]?.col;
  }

  private findAdditionalUsCostColumn(
    worksheet: ExcelJS.Worksheet,
    firstCol: number,
  ): number | undefined {
    for (
      let colNumber = firstCol + 1;
      colNumber <= Math.min(firstCol + 3, worksheet.columnCount);
      colNumber += 1
    ) {
      const headers = this.columnHeaders(worksheet, colNumber);
      const joined = headers.join(" ");
      if (
        this.isUsPriceColumn(headers) &&
        /(additional|2nd|2ns|pack 2)/.test(joined)
      )
        return colNumber;
    }
    return undefined;
  }

  private findLabelCostColumn(
    worksheet: ExcelJS.Worksheet,
  ): number | undefined {
    for (
      let colNumber = 1;
      colNumber <= worksheet.columnCount;
      colNumber += 1
    ) {
      const joined = this.columnHeaders(worksheet, colNumber).join(" ");
      if (
        joined.includes("ship by label") ||
        joined.includes("label shipping not included")
      )
        return colNumber;
    }
    return undefined;
  }

  private columnHeaders(
    worksheet: ExcelJS.Worksheet,
    colNumber: number,
  ): string[] {
    const headers: string[] = [];
    for (
      let rowNumber = 1;
      rowNumber <= Math.min(4, worksheet.rowCount);
      rowNumber += 1
    ) {
      const normalized = normalizeHeader(
        cellText(worksheet.getRow(rowNumber).getCell(colNumber).value),
      );
      if (normalized) headers.push(normalized);
    }
    return headers;
  }

  private isUsPriceColumn(headers: string[]): boolean {
    const joined = headers.join(" ");
    return /\bus\b/.test(joined) || joined.includes("price to us");
  }

  private normalizeIncludedShippingCost(
    firstTotal: number,
    additionalTotal: number,
    labelCost: number,
  ) {
    if (labelCost > 0) {
      return {
        baseCost: this.roundMoney(labelCost),
        shippingCost: this.roundMoney(Math.max(firstTotal - labelCost, 0)),
        additionalShippingCost: this.roundMoney(
          additionalTotal > 0 ? Math.max(additionalTotal - labelCost, 0) : 0,
        ),
        pricingModel: "label-plus-shipping",
      };
    }

    if (additionalTotal > 0) {
      return {
        baseCost: this.roundMoney(additionalTotal),
        shippingCost: this.roundMoney(
          Math.max(firstTotal - additionalTotal, 0),
        ),
        additionalShippingCost: 0,
        pricingModel: "included-shipping-first-additional",
      };
    }

    return {
      baseCost: this.roundMoney(firstTotal),
      shippingCost: 0,
      additionalShippingCost: 0,
      pricingModel: "included-shipping-single",
    };
  }

  private roundMoney(value: number): number {
    return Number(value.toFixed(2));
  }

  private isHeaderLike(value: string): boolean {
    return normalizeHeader(value) === "sku";
  }
}
