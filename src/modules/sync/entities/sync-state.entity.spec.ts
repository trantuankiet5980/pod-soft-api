import { SyncState } from './sync-state.entity';

describe('SyncState', () => {
  it('can store sync cursor state', () => {
    const entity = new SyncState();
    entity.key = 'shopify_backup';
    entity.isDeleted = false;

    expect(entity.key).toBe('shopify_backup');
    expect(entity.isDeleted).toBe(false);
  });
});
