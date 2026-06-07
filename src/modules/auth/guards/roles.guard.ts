import { Injectable, CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../../../common/decorators/roles.decorator";
import { PERMISSIONS_KEY, RequiredPermission } from "../../../common/decorators/permissions.decorator";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<RequiredPermission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (requiredPermissions?.length) {
      return true;
    }

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles?.length) return true;

    const { user } = context.switchToHttp().getRequest<{ user: any }>();
    if (!user) return false;
    if (user.isSuperAdmin || user.is_super_admin) return true;
    
    const checkRole = (role: any): boolean => {
      if (!role) return false;
      const name = role.name;
      const type = role.type;

      if (requiredRoles.includes(name)) {
        return true;
      }

      // Accept any role of type 'admin' if 'Admin' or 'Manager' is required
      if (type === "admin" && (requiredRoles.includes("Admin") || requiredRoles.includes("Manager"))) {
        return true;
      }

      // Accept any role of type 'staff' if 'Employee' is required
      if (type === "staff" && requiredRoles.includes("Employee")) {
        return true;
      }

      return false;
    };

    // Check direct roles
    if (user.userRoles?.some((ur: any) => checkRole(ur.role))) {
      return true;
    }
    
    // Check group roles
    if (user.groups?.some((g: any) => g.groupRoles?.some((gr: any) => checkRole(gr.role)))) {
      return true;
    }
    
    return false;
  }
}
