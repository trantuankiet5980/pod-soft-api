import { SupplierImportController } from './supplier-import.controller';

describe('SupplierImportController', () => {
  it('can be constructed with its service dependency', () => {
    const controller = new SupplierImportController({} as never);

    expect(controller).toBeInstanceOf(SupplierImportController);
  });
});
