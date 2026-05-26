import { UserLayoutHistory } from "./user-layout-history.entity";

describe("UserLayoutHistory", () => {
  it("can store a layout snapshot", () => {
    const entity = new UserLayoutHistory();
    entity.id = "history-id";
    entity.userId = 1;
    entity.screenKey = "dashboard";
    entity.scopeKey = "default";
    entity.layoutSnapshot = [{ id: "orders", visible: true, order: 0 }];
    entity.changedBy = "user";
    entity.isDeleted = false;
    entity.deletedAt = null;

    expect(entity.layoutSnapshot[0].id).toBe("orders");
    expect(entity.changedBy).toBe("user");
    expect(entity.isDeleted).toBe(false);
  });
});
