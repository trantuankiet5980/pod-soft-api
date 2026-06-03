type RoleLike = {
  name?: string | null;
  type?: string | null;
};

type UserRoleLike = {
  role?: RoleLike | null;
};

type GroupRoleLike = {
  role?: RoleLike | null;
};

type GroupLike = {
  groupRoles?: GroupRoleLike[] | null;
};

type UserAccessLike = {
  isSuperAdmin?: boolean;
  is_super_admin?: boolean;
  userRoles?: UserRoleLike[] | null;
  groups?: GroupLike[] | null;
};

function getRoleObjects(user: UserAccessLike): RoleLike[] {
  const directRoles = (user.userRoles || [])
    .map((userRole) => userRole.role)
    .filter((role): role is RoleLike => Boolean(role));

  const groupRoles = (user.groups || [])
    .flatMap((group) => group.groupRoles || [])
    .map((groupRole) => groupRole.role)
    .filter((role): role is RoleLike => Boolean(role));

  return [...directRoles, ...groupRoles];
}

export function getRoleNames(user: UserAccessLike): string[] {
  const names = getRoleObjects(user)
    .map((role) => role.name)
    .filter((name): name is string => Boolean(name));

  return [...new Set(names)];
}

export function getEffectiveRole(user: UserAccessLike): "Admin" | "Manager" | "Employee" {
  if (user.isSuperAdmin || user.is_super_admin) {
    return "Admin";
  }

  const roles = getRoleObjects(user);
  const normalizedRoleNames = roles.map((role) => role.name?.toLowerCase());

  if (normalizedRoleNames.includes("admin")) {
    return "Admin";
  }

  if (normalizedRoleNames.includes("manager")) {
    return "Manager";
  }

  if (roles.some((role) => role.type === "admin")) {
    return "Manager";
  }

  return "Employee";
}
