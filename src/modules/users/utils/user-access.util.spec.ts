import { getEffectiveRole, getRoleNames } from "./user-access.util";

describe("user-access.util", () => {
  it("returns Admin for a super admin user", () => {
    expect(getEffectiveRole({ isSuperAdmin: true })).toBe("Admin");
  });

  it("returns Admin for an explicit Admin role", () => {
    const user = {
      userRoles: [{ role: { name: "Admin", type: "admin" } }],
    };

    expect(getEffectiveRole(user)).toBe("Admin");
    expect(getRoleNames(user)).toEqual(["Admin"]);
  });

  it("returns Manager for manager/admin-type roles that are not the root Admin role", () => {
    expect(
      getEffectiveRole({
        userRoles: [{ role: { name: "Manager", type: "admin" } }],
      }),
    ).toBe("Manager");

    expect(
      getEffectiveRole({
        userRoles: [{ role: { name: "Operations Lead", type: "admin" } }],
      }),
    ).toBe("Manager");
  });

  it("includes group-inherited roles when deriving names and effective role", () => {
    const user = {
      userRoles: [{ role: { name: "Staff", type: "staff" } }],
      groups: [
        {
          groupRoles: [{ role: { name: "Manager", type: "admin" } }],
        },
      ],
    };

    expect(getRoleNames(user)).toEqual(["Staff", "Manager"]);
    expect(getEffectiveRole(user)).toBe("Manager");
  });

  it("defaults to Employee when no elevated role exists", () => {
    expect(
      getEffectiveRole({
        userRoles: [{ role: { name: "Staff", type: "staff" } }],
      }),
    ).toBe("Employee");
  });
});
