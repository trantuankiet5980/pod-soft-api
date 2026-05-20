import { SyncService } from './sync.service';

describe('SyncService', () => {
  it('can be constructed with integration and repository dependencies', () => {
    const service = new SyncService(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    expect(service).toBeInstanceOf(SyncService);
  });
});
