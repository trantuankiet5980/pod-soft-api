import { AddSettingsRbacNavigationItems20260604132000 } from "./20260604132000-AddSettingsRbacNavigationItems";

describe("AddSettingsRbacNavigationItems20260604132000", () => {
  it("defines reversible migration hooks", () => {
    const migration = new AddSettingsRbacNavigationItems20260604132000();

    expect(migration.name).toBe("AddSettingsRbacNavigationItems20260604132000");
    expect(typeof migration.up).toBe("function");
    expect(typeof migration.down).toBe("function");
  });
});
