import { RbacAction } from "./rbac-action.entity";

describe("RbacAction", () => {
  it("can store an action bit definition", () => {
    const entity = new RbacAction();
    entity.key = "view";
    entity.label = "Xem";
    entity.bitValue = 1;
    entity.type = "BASE";
    entity.isActive = true;

    expect(entity.key).toBe("view");
    expect(entity.bitValue).toBe(1);
  });
});
