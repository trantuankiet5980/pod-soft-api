import { NavItem } from "./nav-item.entity";

describe("NavItem", () => {
  it("can store nav item data", () => {
    const entity = new NavItem();
    entity.key = "dashboard";
    entity.label = "Dashboard";
    entity.href = "/manager/dashboard";
    entity.icon = "LayoutDashboard";
    entity.view = "manager";

    expect(entity.key).toBe("dashboard");
    expect(entity.label).toBe("Dashboard");
    expect(entity.href).toBe("/manager/dashboard");
    expect(entity.icon).toBe("LayoutDashboard");
    expect(entity.view).toBe("manager");
  });
});
