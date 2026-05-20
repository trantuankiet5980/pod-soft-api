import { SupplierImportService } from "./supplier-import.service";

describe("SupplierImportService", () => {
  it("can be constructed with repository and supplier cost dependencies", () => {
    const repository = { create: jest.fn(), save: jest.fn() };
    const supplierCostService = { upsertMany: jest.fn() };

    const service = new SupplierImportService(
      repository as never,
      supplierCostService as never,
    );

    expect(service).toBeInstanceOf(SupplierImportService);
  });
});
