import { UserNavPreference } from "./user-nav-preference.entity";

describe("UserNavPreference", () => {
  it("can store user navigation preference data", () => {
    const entity = new UserNavPreference();
    entity.userId = 1;
    entity.navOrder = { manager: ["dashboard", "orders"], employee: ["my-account"] };
    entity.isDeleted = false;

    expect(entity.userId).toBe(1);
    expect(entity.navOrder.manager).toEqual(["dashboard", "orders"]);
    expect(entity.navOrder.employee).toEqual(["my-account"]);
    expect(entity.isDeleted).toBe(false);
  });
});

