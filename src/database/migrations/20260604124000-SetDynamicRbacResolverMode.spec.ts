import { SetDynamicRbacResolverMode20260604124000 } from "./20260604124000-SetDynamicRbacResolverMode";

describe("SetDynamicRbacResolverMode20260604124000", () => {
  it("defines reversible migration hooks", () => {
    const migration = new SetDynamicRbacResolverMode20260604124000();

    expect(migration.name).toBe("SetDynamicRbacResolverMode20260604124000");
    expect(typeof migration.up).toBe("function");
    expect(typeof migration.down).toBe("function");
  });
});
