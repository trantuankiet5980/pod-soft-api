import { SystemSite } from "./permission.entity";
import { RbacModule } from "./rbac-module.entity";

describe("RbacModule", () => {
  it("can store a dynamic module key", () => {
    const entity = new RbacModule();
    entity.site = SystemSite.ADMIN;
    entity.key = "authorization";
    entity.label = "Authorization";
    entity.legacyModule = 6;

    expect(entity.key).toBe("authorization");
    expect(entity.site).toBe(SystemSite.ADMIN);
  });
});
