import { QueryRunner } from 'typeorm';
import { Logger } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { SeedSuperAdminAccount20260527120000 } from './20260527120000-SeedSuperAdminAccount';
import { SUPER_ADMIN_ID, ADMIN_ROLE_ID } from '../../common/constants/roles.constant';
import { RoleType } from '../../modules/authorization/entities/role.entity';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed_password'),
}));

describe('SeedSuperAdminAccount20260527120000', () => {
  let migration: SeedSuperAdminAccount20260527120000;
  let queryRunnerMock: jest.Mocked<QueryRunner>;

  beforeEach(() => {
    migration = new SeedSuperAdminAccount20260527120000();
    queryRunnerMock = {
      query: jest.fn().mockImplementation(async (query: string) => {
        if (query.includes('SELECT id FROM "permissions"')) {
          return [{ id: 1 }, { id: 2 }];
        }
        return [];
      }),
    } as unknown as jest.Mocked<QueryRunner>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(migration).toBeDefined();
  });

  describe('up', () => {
    it('should successfully run the up migration', async () => {
      // Mock Logger to keep test output clean
      const loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();

      await migration.up(queryRunnerMock);

      expect(bcrypt.hash).toHaveBeenCalledWith('S#p3r_@dm1n_P@ss_2026!*', 12);

      // Check user insertion
      expect(queryRunnerMock.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO "users"'),
        [SUPER_ADMIN_ID, 'superadmin', 'hashed_password', 'System Super Admin', true]
      );

      // Check role insertion
      expect(queryRunnerMock.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO "roles"'),
        [ADMIN_ROLE_ID, 'Admin', RoleType.ADMIN, 'Super Admin role with all permissions']
      );

      // Check role permissions insertion
      expect(queryRunnerMock.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO "role_permissions"'),
        [ADMIN_ROLE_ID, 1]
      );
      expect(queryRunnerMock.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO "role_permissions"'),
        [ADMIN_ROLE_ID, 2]
      );

      // Check user role assignment
      expect(queryRunnerMock.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO "user_roles"'),
        [SUPER_ADMIN_ID, ADMIN_ROLE_ID]
      );

      loggerSpy.mockRestore();
    });
  });

  describe('down', () => {
    it('should successfully run the down migration', async () => {
      await migration.down(queryRunnerMock);

      expect(queryRunnerMock.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM "user_roles"'),
        [SUPER_ADMIN_ID, ADMIN_ROLE_ID]
      );

      expect(queryRunnerMock.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM "role_permissions"'),
        [ADMIN_ROLE_ID]
      );

      expect(queryRunnerMock.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM "roles"'),
        [ADMIN_ROLE_ID]
      );

      expect(queryRunnerMock.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM "users"'),
        [SUPER_ADMIN_ID]
      );
    });
  });
});
