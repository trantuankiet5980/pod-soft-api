import * as ExcelJS from "exceljs";
import {
  SupplierCostImportRow,
  SupplierParser,
  SupplierParserResult,
  cellText,
  money,
} from "./supplier-parser.interface";

interface LenfulPriceSheetConfig {
  name: string;
  productCol: number;
  variantCol: number;
  sizeCol: number;
  baseCostCol: number;
  shippingCol: number;
  additionalShippingCol: number;
  brandCol?: number;
}

interface LenfulSkuRow {
  rowNumber: number;
  productName: string;
  category: string;
  color: string;
  size: string;
  printingArea: string;
  skuDtf: string;
  skuDtg: string;
}

export class LenfulParser implements SupplierParser {
  supplierCode = "lenful";
  supplierName = "LENFUL";

  private readonly priceSheets: LenfulPriceSheetConfig[] = [
    {
      name: "US 2D SHIRTS",
      productCol: 1,
      brandCol: 2,
      variantCol: 3,
      sizeCol: 4,
      baseCostCol: 5,
      shippingCol: 10,
      additionalShippingCol: 11,
    },
    {
      name: "US 3D Shirts",
      productCol: 1,
      variantCol: 2,
      sizeCol: 3,
      baseCostCol: 4,
      shippingCol: 5,
      additionalShippingCol: 6,
    },
    {
      name: "US Non-Apparel",
      productCol: 1,
      variantCol: 2,
      sizeCol: 3,
      baseCostCol: 4,
      shippingCol: 9,
      additionalShippingCol: 10,
    },
  ];

  parse(workbook: ExcelJS.Workbook): SupplierParserResult {
    const errors: string[] = [];
    const rows: SupplierCostImportRow[] = [];
    const seen = new Set<string>();
    const skuRows = this.readSkuRows(workbook);
    const skuRowsBySize = this.groupSkuRowsBySize(skuRows);

    if (!skuRows.length) {
      errors.push("LENFUL US SKU sheet is missing or empty");
      return { rows, errors };
    }

    for (const config of this.priceSheets) {
      const worksheet = workbook.getWorksheet(config.name);
      if (!worksheet) continue;

      for (let rowNumber = 5; rowNumber <= worksheet.rowCount; rowNumber += 1) {
        const row = worksheet.getRow(rowNumber);
        const productName = cellText(row.getCell(config.productCol).value);
        const variant = cellText(row.getCell(config.variantCol).value);
        const size = cellText(row.getCell(config.sizeCol).value);
        const baseCost = money(row.getCell(config.baseCostCol).value);
        if (!productName || !size || baseCost <= 0) continue;

        const matches = this.findSkuMatches({
          skuRows: skuRowsBySize.get(this.normalizeSize(size)) ?? skuRows,
          productName,
          variant,
          size,
        });

        if (!matches.length) {
          if (errors.length < 50) {
            errors.push(
              `LENFUL SKU not found for ${config.name} row ${rowNumber}: ${productName} / ${variant} / ${size}`,
            );
          }
          continue;
        }

        for (const match of matches) {
          const skuValues = [
            { supplierSku: match.skuDtf, skuType: "SKU DTF" },
            { supplierSku: match.skuDtg, skuType: "SKU DTG" },
          ].filter((sku) => sku.supplierSku);

          for (const sku of skuValues) {
            const key = [
              sku.supplierSku,
              productName,
              match.color,
              match.size || size,
            ]
              .map((value) => value.trim().toLowerCase())
              .join("|");
            if (seen.has(key)) continue;
            seen.add(key);

            rows.push({
              supplierSku: sku.supplierSku,
              supplierName: this.supplierName,
              productType: productName,
              color: match.color,
              size: match.size || size,
              baseCost,
              shippingCost: money(row.getCell(config.shippingCol).value),
              additionalShippingCost: money(
                row.getCell(config.additionalShippingCol).value,
              ),
              currency: "USD",
              active: true,
              rawSource: {
                priceSheet: worksheet.name,
                priceRowNumber: rowNumber,
                skuSheet: "US SKU",
                skuRowNumber: match.rowNumber,
                skuType: sku.skuType,
                category: match.category,
                priceVariant: variant,
                brand: config.brandCol
                  ? cellText(row.getCell(config.brandCol).value)
                  : undefined,
                printingArea: match.printingArea,
              },
            });
          }
        }
      }
    }

    if (rows.length === 0)
      errors.push("No LENFUL rows parsed; check workbook structure");
    return { rows, errors };
  }

  private readSkuRows(workbook: ExcelJS.Workbook): LenfulSkuRow[] {
    const worksheet = workbook.getWorksheet("US SKU");
    if (!worksheet) return [];

    const rows: LenfulSkuRow[] = [];
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
      const row = worksheet.getRow(rowNumber);
      const productName = cellText(row.getCell(1).value);
      const skuDtf = cellText(row.getCell(6).value);
      const skuDtg = cellText(row.getCell(7).value);
      if (!productName || (!skuDtf && !skuDtg)) continue;

      rows.push({
        rowNumber,
        productName,
        category: cellText(row.getCell(2).value),
        color: cellText(row.getCell(3).value),
        size: cellText(row.getCell(4).value),
        printingArea: cellText(row.getCell(5).value),
        skuDtf,
        skuDtg,
      });
    }
    return rows;
  }

  private groupSkuRowsBySize(
    rows: LenfulSkuRow[],
  ): Map<string, LenfulSkuRow[]> {
    const grouped = new Map<string, LenfulSkuRow[]>();
    for (const row of rows) {
      const sizes = new Set([this.normalizeSize(row.size)]);
      if (!row.size || this.normalizeSize(row.size) === "onesize")
        sizes.add("onesize");
      for (const size of sizes) {
        const current = grouped.get(size) ?? [];
        current.push(row);
        grouped.set(size, current);
      }
    }
    return grouped;
  }

  private findSkuMatches(input: {
    skuRows: LenfulSkuRow[];
    productName: string;
    variant: string;
    size: string;
  }): LenfulSkuRow[] {
    return input.skuRows.filter((skuRow) => {
      return (
        this.sizeMatches(input.size, skuRow.size) &&
        this.productMatches(
          input.productName,
          skuRow.productName,
          input.variant,
          skuRow.color,
        ) &&
        this.variantMatches(input.variant, skuRow)
      );
    });
  }

  private productMatches(
    priceProduct: string,
    skuProduct: string,
    variant: string,
    color: string,
  ): boolean {
    const price = this.normalizeProduct(priceProduct);
    const sku = this.normalizeProduct(skuProduct);
    let skuWithoutVariant = sku;

    if (!this.isPrintingArea(variant)) {
      for (const token of [variant, color]) {
        const normalizedToken = this.normalizeProduct(token);
        if (normalizedToken)
          skuWithoutVariant = skuWithoutVariant.replace(normalizedToken, "");
      }
    }

    const candidates = [sku, skuWithoutVariant].filter(Boolean);
    return (
      sku === price ||
      skuWithoutVariant === price ||
      candidates.some(
        (candidate) => candidate.includes(price) || price.includes(candidate),
      )
    );
  }

  private variantMatches(priceVariant: string, skuRow: LenfulSkuRow): boolean {
    const variant = this.normalizeProduct(priceVariant);
    if (!variant) return true;

    if (this.isPrintingArea(priceVariant)) {
      const skuPrintingArea = this.normalizeProduct(skuRow.printingArea);
      return !skuPrintingArea || skuPrintingArea === variant;
    }

    const skuColor = this.normalizeProduct(skuRow.color);
    if (!skuColor) return true;
    return variant.includes(skuColor) || skuColor.includes(variant);
  }

  private sizeMatches(priceSize: string, skuSize: string): boolean {
    const price = this.normalizeSize(priceSize);
    const sku = this.normalizeSize(skuSize);
    return !sku || sku === "onesize" || price === sku;
  }

  private isPrintingArea(value: string): boolean {
    return ["oneside", "bothsides", "allover"].includes(
      this.normalizeProduct(value),
    );
  }

  private normalizeProduct(value: string): string {
    return value
      .toLowerCase()
      .replace(/\bdtf\b/g, "")
      .replace(/\bdtg\b/g, "")
      .replace(/t-shirts/g, "tshirt")
      .replace(/t-shirt/g, "tshirt")
      .replace(/\bt shirt\b/g, "tshirt")
      .replace(/\btee\b/g, "tshirt")
      .replace(/\busa?\b/g, "")
      .replace(/\b2d\b/g, "")
      .replace(/\b3d\b/g, "")
      .replace(/\boz\b/g, "oz")
      .replace(/[^a-z0-9]/g, "")
      .replace(/tshirts/g, "tshirt")
      .trim();
  }

  private normalizeSize(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]/g, "");
  }
}
