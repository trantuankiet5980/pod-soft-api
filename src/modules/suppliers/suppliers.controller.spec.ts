import { SuppliersController } from './suppliers.controller';

describe('SuppliersController', () => {
  it('can be constructed with its service dependency', () => {
    const controller = new SuppliersController({} as never);

    expect(controller).toBeInstanceOf(SuppliersController);
  });
});
