import { OrderItem } from './order-item.entity';

describe('OrderItem', () => {
  it('can store mapped supplier SKU data', () => {
    const entity = new OrderItem();
    entity.supplierSku = 'BCCS3W0XS';
    entity.isDeleted = false;

    expect(entity.supplierSku).toBe('BCCS3W0XS');
    expect(entity.isDeleted).toBe(false);
  });
});
