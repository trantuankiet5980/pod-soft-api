import { BadRequestException } from "@nestjs/common";
import { RbacChangeLogService } from "./rbac-change-log.service";

describe("RbacChangeLogService", () => {
  it("rejects RBAC changes without reason", async () => {
    const service = new RbacChangeLogService({} as any);

    await expect(
      service.write({
        action: "update_role_matrix",
        entityType: "role",
        reason: " ",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("writes RBAC change log with a reason", async () => {
    const systemLogsService = {
      createLog: jest.fn().mockResolvedValue({ id: 1 }),
    };
    const service = new RbacChangeLogService(systemLogsService as any);

    await service.write({
      action: "set_resolver_mode",
      entityType: "system_config",
      reason: "emergency rollback",
    });

    expect(systemLogsService.createLog).toHaveBeenCalledWith(
      null,
      "Users & Roles",
      "RBAC",
      "set_resolver_mode",
      expect.objectContaining({
        entity: "system_config",
        metadata: { reason: "emergency rollback" },
      }),
    );
  });
});
