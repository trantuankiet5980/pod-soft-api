import * as ExcelJS from "exceljs";
import { DreamshipParser } from "./dreamship.parser";
import { FalconprintParser } from "./falconprint.parser";
import { FlashpodParser } from "./flashpod.parser";
import { LenfulParser } from "./lenful.parser";
import { MerchizeParser } from "./merchize.parser";
import { PrintwayParser } from "./printway.parser";
import { SwiftpodParser } from "./swiftpod.parser";
import { ZootpopParser } from "./zootpop.parser";

describe("supplier parsers", () => {
  it("parses Dreamship rows", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Item Variants New");
    sheet.addRow([
      "item_id",
      "item_name",
      "Item Varriant ID (SKU)",
      "color",
      "size",
      "availability",
      "basic_cost",
      "plus_cost",
      "Shipping fee (Economy)",
    ]);
    sheet.addRow([
      "7",
      "Unisex T-Shirt",
      "295",
      "Black",
      "S",
      "in_stock",
      "6.99",
      "5.79",
      "5.19",
    ]);

    const result = new DreamshipParser().parse(workbook);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "295",
      baseCost: 6.99,
      shippingCost: 5.19,
    });
  });

  it("parses FalconPrint-Fulfillment rows", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("USA Factory");
    sheet.addRow([
      "SKU",
      "Product Size",
      "Product Name",
      "Picture",
      null,
      "Details",
      "Template",
      "Price to US",
      "Price to US",
      "Price to US",
    ]);
    sheet.addRow([
      "SKU",
      "Product Size",
      "Product Name",
      "Picture",
      null,
      "Details",
      "Template",
      "Standard (Including Shipping)",
      "Standard (Including Shipping)",
      "Label (Shipping not included)",
    ]);
    sheet.addRow([
      "SKU",
      "Product Size",
      "Product Name",
      "Picture",
      null,
      "Details",
      "Template",
      "First",
      "Additional item(s)",
      "Ship by Label",
    ]);
    sheet.addRow([]);
    sheet.addRow([
      "OAFPQUECAGS073P01",
      "62x4.5inch",
      "V-Neck Graduation Stole",
      null,
      null,
      null,
      null,
      "15.3",
      "15.3",
      "9.9",
    ]);

    const result = new FalconprintParser().parse(workbook);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "OAFPQUECAGS073P01",
      supplierName: "FalconPrint-Fulfillment",
      baseCost: 9.9,
      shippingCost: 5.4,
      additionalShippingCost: 5.4,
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
    const sheet = workbook.addWorksheet("US Non-Apparel");
    sheet.addRow([]);
    sheet.addRow([]);
    sheet.addRow([
      "Product Name",
      "Product Variant",
      "SKU",
      "Size",
      "Price item",
      null,
      null,
      null,
      null,
      "US Shipping (Standard)",
      "US Shipping (Standard)",
    ]);
    sheet.addRow([
      "Product Name",
      "Product Variant",
      "SKU",
      "Size",
      "Price item",
      null,
      null,
      null,
      null,
      "First item",
      "Additional item",
    ]);
    sheet.addRow([
      "US Ceramic Mug 11 OZ",
      "White",
      "LFUG13W11OZ",
      "11 OZ",
      "4",
      null,
      null,
      null,
      null,
      "5.5",
      "3.5",
    ]);

    const result = new LenfulParser().parse(workbook);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "LFUG13W11OZ",
      supplierName: "LENFUL",
      baseCost: 4,
      shippingCost: 5.5,
      additionalShippingCost: 3.5,
    });
  });

  it("parses Merchize rows", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("US");
    sheet.addRow([
      "",
      "",
      "",
      "",
      "",
      "BASE COST ($)",
      "BASE COST ($)",
      "BASE COST ($)",
      "SHIPPING FEE ($)",
      "SHIPPING FEE ($)",
    ]);
    sheet.addRow([
      "Product Title",
      "Link",
      "Variant",
      "SKU+size",
      "SKU prefix",
      "Tier 1 (0-999)",
      "Tier 2 (1000-2999)",
      "Tier 3 (>3000)",
      "US shipping fee (1st item)",
      "US additional shipping fee",
    ]);
    sheet.addRow([
      "Canvas",
      "https://example.com",
      "8x12",
      "CV15 8x12",
      "CV15",
      "14.59",
      "-",
      "-",
      "7.99",
      "7.99",
    ]);

    const result = new MerchizeParser().parse(workbook);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "CV15 8x12",
      baseCost: 14.59,
      shippingCost: 7.99,
    });
  });

  it("parses Merchize VN rows by generating SKU from prefix and variants", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("VN");
    sheet.addRow([]);
    sheet.addRow([]);
    sheet.addRow([
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "BASE COST ($)",
      "BASE COST ($)",
      "BASE COST ($)",
      "SHIPPING FEE ($)",
      "SHIPPING FEE ($)",
    ]);
    sheet.addRow([
      "Product Title",
      "Link",
      "Category",
      "Product type (Old)",
      "Product type",
      "SKU prefix",
      "Type",
      "Size",
      "Color",
      "Tier 1 (0-999)",
      "Tier 2 (1000-2999)",
      "Tier 3 (>3000)",
      "US shipping fee (1st item)",
      "US additional shipping fee",
    ]);
    sheet.addRow([
      "Classic Unisex T-Shirt",
      "https://example.com",
      "Men",
      "T-SHIRT",
      "T-SHIRT",
      "T500",
      "",
      "S",
      "",
      "5.49",
      "5.49",
      "5.49",
      "6.29",
      "2.25",
    ]);
    sheet.addRow([
      "House Flag",
      "https://example.com",
      "Home",
      "FLAG",
      "FLAG_12",
      "FLAH",
      "Vertical House",
      "Default",
      "",
      "13",
      "12.5",
      "12",
      "0",
      "0",
    ]);
    sheet.addRow([
      "Ceramic Mug",
      "https://example.com",
      "Home",
      "MUG",
      "MUG_03CN",
      "11MG",
      "",
      "11oz",
      "White",
      "5.5",
      "5.5",
      "5.5",
      "7.99",
      "4.99",
    ]);

    const result = new MerchizeParser().parse(workbook);
    expect(result.rows).toHaveLength(3);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "T500 S",
      baseCost: 5.49,
      shippingCost: 6.29,
    });
    expect(result.rows[1]).toMatchObject({
      supplierSku: "FLAH Vertical House",
      baseCost: 13,
    });
    expect(result.rows[2]).toMatchObject({
      supplierSku: "11MG 11oz-White",
      baseCost: 5.5,
      shippingCost: 7.99,
    });
  });

  it("prefers Merchize SKU Variant when the column is present", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("VN");
    sheet.addRow([]);
    sheet.addRow([]);
    sheet.addRow([
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "BASE COST ($)",
      "BASE COST ($)",
      "BASE COST ($)",
      "SHIPPING FEE ($)",
      "SHIPPING FEE ($)",
    ]);
    sheet.addRow([
      "Product Title",
      "Link",
      "Category",
      "Product type",
      "SKU prefix",
      "Type",
      "Size",
      "Color",
      "SKU Variant",
      "Tier 1 (0-999)",
      "Tier 2 (1000-2999)",
      "Tier 3 (>3000)",
      "US shipping fee (1st item)",
      "US additional shipping fee",
    ]);
    sheet.addRow([
      "Ceramic Mug",
      "https://example.com",
      "Home",
      "MUG_03CN",
      "11MG",
      "",
      "11oz",
      "White",
      "MZ-11MG-WHITE-11OZ",
      "5.5",
      "5.5",
      "5.5",
      "7.99",
      "4.99",
    ]);

    const result = new MerchizeParser().parse(workbook);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "MZ-11MG-WHITE-11OZ",
      baseCost: 5.5,
      shippingCost: 7.99,
      additionalShippingCost: 4.99,
    });
  });

  it("parses Merchize low-cost VN rows only when SKU Variant is provided", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Low-cost Product List VN");
    sheet.addRow([
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "BASE COST ($)",
      "BASE COST ($)",
      "BASE COST ($)",
      "SHIPPING FEE ($)",
      "SHIPPING FEE ($)",
    ]);
    sheet.addRow([
      "Catalog title",
      "Product type",
      "Link",
      "SKU Catalog",
      "Type",
      "Size",
      "Color",
      "Printing method",
      "Note",
      "SKU Variant",
      "Tier 1 (0-999)",
      "Tier 2 (1000-2999)",
      "Tier 3 (>3000)",
      "US shipping fee (1st item)",
      "US additional shipping fee",
    ]);
    sheet.addRow([
      "Baseball Jersey",
      "JERS_V3_04",
      "",
      "JEV3",
      "",
      "XS",
      "",
      "",
      "",
      "",
      "13",
      "12.75",
      "12.5",
      "0",
      "0",
    ]);
    sheet.addRow([
      "Baseball Jersey",
      "JERS_V3_04",
      "",
      "JEV3",
      "",
      "S",
      "",
      "",
      "",
      "JEV3-S-LOW",
      "13",
      "12.75",
      "12.5",
      "0",
      "0",
    ]);

    const result = new MerchizeParser().parse(workbook);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({
      supplierSku: "JEV3-S-LOW",
      baseCost: 13,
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
