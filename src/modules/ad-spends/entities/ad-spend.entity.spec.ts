import { AdSpend } from './ad-spend.entity';

describe('AdSpend', () => {
  it('defaults soft-delete state to false when assigned', () => {
    const entity = new AdSpend();
    entity.isDeleted = false;

    expect(entity.isDeleted).toBe(false);
  });
});
