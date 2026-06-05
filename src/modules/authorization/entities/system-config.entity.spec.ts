import { SystemConfig } from "./system-config.entity";

describe("SystemConfig", () => {
  it("stores a mutable config value", () => {
    const entity = new SystemConfig();
    entity.key = "rbac_resolver_mode";
    entity.value = "dual";

    expect(entity.key).toBe("rbac_resolver_mode");
    expect(entity.value).toBe("dual");
  });
});
