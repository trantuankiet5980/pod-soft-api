import { Injectable, CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PERMISSIONS_KEY, RequiredPermission } from "../../../common/decorators/permissions.decorator";
import { SystemFeature } from "../../authorization/entities/permission.entity";

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<RequiredPermission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) {
      return false;
    }

    // 1. Root Super Admin bypass
    if (user.isSuperAdmin === true) {
      return true;
    }

    // 2. Use aggregated permissions refreshed by SessionSerializer.
    const userPermissions = user._permissions || [];

    // 3. Match against required permissions using Bitwise AND check
    return requiredPermissions.every((req) => {
      const reqFeature = req.feature ?? SystemFeature.DEFAULT;
      const permissions = userPermissions as Array<{
        site: number;
        module: number;
        feature: number;
        action: number;
      }>;
      
      // Aggregate action bits for this site:module:feature coordinate
      const actionsMask = permissions
        .filter(
          (p: any) =>
            p.site === req.site &&
            p.module === req.module &&
            p.feature === reqFeature,
        )
        .reduce((mask: number, p) => mask | p.action, 0);

      // Perform the Bitwise AND check
      return (actionsMask & req.action) === req.action;
    });
  }
}
