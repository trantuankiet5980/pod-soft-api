import { RbacFeatureAction } from "./rbac-feature-action.entity";

describe("RbacFeatureAction", () => {
  it("links one feature to one action", () => {
    const entity = new RbacFeatureAction();
    entity.featureId = 10;
    entity.actionId = 1;

    expect(entity.featureId).toBe(10);
    expect(entity.actionId).toBe(1);
  });
});
