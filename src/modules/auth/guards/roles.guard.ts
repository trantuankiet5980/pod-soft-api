import { Injectable, CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../../../common/decorators/roles.decorator";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles?.length) return true;

    const { user } = context.switchToHttp().getRequest<{ user: any }>();
    if (!user) return false;
    if (user.isSuperAdmin || user.is_super_admin) return true;
    
    // Check direct roles
    if (user.userRoles?.some((ur: any) => requiredRoles.includes(ur.role?.name))) {
      return true;
    }
    
    // Check group roles
    if (user.groups?.some((g: any) => g.groupRoles?.some((gr: any) => requiredRoles.includes(gr.role?.name)))) {
      return true;
    }
    
    return false;
  }
}
