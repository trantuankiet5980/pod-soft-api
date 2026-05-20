import * as ExcelJS from "exceljs";
import { DreamshipParser } from "./dreamship.parser";
import { FlashpodParser } from "./flashpod.parser";
import { LenfulParser } from "./lenful.parser";
import { MerchizeParser } from "./merchize.parser";
import { PrintwayParser } from "./printway.parser";
import { SwiftpodParser } from "./swiftpod.parser";
import { ZootpopParser } from "./zootpop.parser";

describe("supplier parsers", () => {
  it("parses Dreamship rows", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Item Variants");
    sheet.addRow([
      "Product ID",
      "Product Name",
      "Item Varriant ID",
      "color",
      "size",
      "plus_cost",
    ]);
    sheet.addRow(["7", "Unisex T-Shirt", "295", "Black", "S", "5.79"]);

    const result = new DreamshipParser().parse(workbook);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "295",
      baseCost: 5.79,
    });
  });

  it("parses FlashPOD rows", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Price List");
    sheet.addRow([]);
    sheet.addRow([]);
    sheet.addRow([]);
    sheet.addRow([
      "Home Decor",
      "2 layers",
      null,
      "Suncatcher",
      "S0011SS",
      null,
      "6 inch",
      null,
      "9.4",
      "4.9",
      null,
      "4.5",
      "1.0",
    ]);

    const result = new FlashpodParser().parse(workbook);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "S0011SS",
      baseCost: 4.9,
      shippingCost: 4.5,
    });
  });

  it("parses LENFUL rows", () => {
    const workbook = new ExcelJS.Workbook();
    const skuSheet = workbook.addWorksheet("US SKU");
    skuSheet.addRow([
      "Product",
      "Category",
      "Color",
      "Size",
      "Printing area",
      "SKU DTF",
      "SKU DTG",
    ]);
    skuSheet.addRow([
      "US Tee",
      "Apparel",
      "Black",
      "XS",
      "One side",
      "LFUS-TEE-BLK-XS",
      "LFUS-TEE-BLK-XS-DTG",
    ]);

    const sheet = workbook.addWorksheet("US 2D SHIRTS");
    sheet.addRow([]);
    sheet.addRow([]);
    sheet.addRow([]);
    sheet.addRow([]);
    sheet.addRow([
      "US Tee",
      "BELLA 3001",
      "One side",
      "XS",
      "10.5",
      null,
      null,
      null,
      null,
      "5.5",
      "2.5",
    ]);

    const result = new LenfulParser().parse(workbook);
    expect(result.rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          supplierSku: "LFUS-TEE-BLK-XS",
          supplierName: "LENFUL",
          baseCost: 10.5,
          shippingCost: 5.5,
        }),
        expect.objectContaining({
          supplierSku: "LFUS-TEE-BLK-XS-DTG",
          supplierName: "LENFUL",
          baseCost: 10.5,
          shippingCost: 5.5,
        }),
      ]),
    );
  });

  it("parses Merchize rows", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("US");
    sheet.addRow([
      "Product Title",
      "Product type",
      "Variant",
      "SKU+size",
      "SKU",
      "Tier 1 (0-999)",
      "US shipping fee (1st item)",
      "US additional shipping fee",
    ]);
    sheet.addRow([
      "Hawaiian Shirt",
      "HAWAII",
      "S",
      "HWSH2 S",
      "HWSH2",
      "14.5",
      "4.1",
      "2.1",
    ]);

    const result = new MerchizeParser().parse(workbook);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "HWSH2 S",
      baseCost: 14.5,
      shippingCost: 4.1,
    });
  });

  it("parses Printway rows", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Made in VN");
    sheet.addRow([
      "ProductName",
      "ProductCode",
      "SKU",
      "Variant",
      "TITANIUM NEW",
      "Shipping fee new",
      "Additional fee",
    ]);
    sheet.addRow([
      "Tumbler",
      "WSSTL",
      "PW-WSSTL",
      "12 OZ",
      "$7.45",
      "$9.53",
      "$7.70",
    ]);

    const result = new PrintwayParser().parse(workbook);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "PW-WSSTL",
      baseCost: 7.45,
      shippingCost: 9.53,
    });
  });

  it("parses SwiftPOD rows", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Apparel");
    sheet.addRow([
      "Style",
      "Color",
      "Size",
      "SKU",
      "Brand",
      "Product Name",
      "Blank Price",
      "Print Price",
      "Blank+Print",
    ]);
    sheet.addRow([
      "3001",
      "ASPHALT",
      "XS",
      "UNPT4B0XS",
      "BELLACANVAS",
      "TEE",
      "3.5",
      "3.5",
      "7",
    ]);

    const result = new SwiftpodParser().parse(workbook);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "UNPT4B0XS",
      baseCost: 7,
    });
  });

  it("parses Zootpop rows", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Catalog tổng");
    sheet.addRow([]);
    sheet.addRow([]);
    sheet.addRow([
      "Suncatcher",
      null,
      "2 layer",
      "SCC",
      "6 inch",
      null,
      "10.1",
      "5.6",
      "4.5",
      "1.0",
    ]);

    const result = new ZootpopParser().parse(workbook);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "SCC",
      baseCost: 5.6,
      shippingCost: 4.5,
    });
  });
});
