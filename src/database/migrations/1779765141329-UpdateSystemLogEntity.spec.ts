import { QueryRunner } from 'typeorm';
import { UpdateSystemLogEntity1779765141329 } from './1779765141329-UpdateSystemLogEntity';

describe('UpdateSystemLogEntity1779765141329', () => {
  let migration: UpdateSystemLogEntity1779765141329;
  let queryRunner: jest.Mocked<QueryRunner>;

  beforeEach(() => {
    migration = new UpdateSystemLogEntity1779765141329();
    queryRunner = {
      query: jest.fn(),
    } as unknown as jest.Mocked<QueryRunner>;
  });

  it('should be defined', () => {
    expect(migration).toBeDefined();
  });

  describe('up', () => {
    it('should execute up queries', async () => {
      await migration.up(queryRunner);
      expect(queryRunner.query).toHaveBeenCalled();
    });
  });

  describe('down', () => {
    it('should execute down queries', async () => {
      await migration.down(queryRunner);
      expect(queryRunner.query).toHaveBeenCalled();
    });
  });
});
