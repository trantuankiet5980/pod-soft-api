import { UserLayoutConfig } from "./user-layout-config.entity";

describe("UserLayoutConfig", () => {
  it("can store a user screen layout override", () => {
    const entity = new UserLayoutConfig();
    entity.id = "layout-id";
    entity.userId = 1;
    entity.screenKey = "dashboard";
    entity.scopeKey = "default";
    entity.layout = [{ id: "revenue", visible: true, order: 0 }];
    entity.meta = { filter: "today" };
    entity.version = 1;
    entity.isDeleted = false;
    entity.deletedAt = null;

    expect(entity.layout[0]).toMatchObject({ id: "revenue", order: 0 });
    expect(entity.isDeleted).toBe(false);
    expect(entity.deletedAt).toBeNull();
  });
});
