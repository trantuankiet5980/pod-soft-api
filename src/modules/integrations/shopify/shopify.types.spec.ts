import type { ShopifyOrder } from './shopify.types';

describe('Shopify types', () => {
  it('accepts a partial order shape for compile-time checks', () => {
    const order: Partial<ShopifyOrder> = { id: 123 };

    expect(order.id).toBe(123);
  });
});
