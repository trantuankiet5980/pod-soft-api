import { PassportSerializer } from "@nestjs/passport";
import { Injectable } from "@nestjs/common";
import { UsersService } from "../../users/users.service";
import { User } from "../../users/entities/user.entity";
import { getEffectiveRole, getRoleNames } from "../../users/utils/user-access.util";

@Injectable()
export class SessionSerializer extends PassportSerializer {
  constructor(private readonly usersService: UsersService) {
    super();
  }

  private async buildSessionPayload(userId: number) {
    const fullUser = await this.usersService.findOneOrFail(userId);
    const permissions = await this.usersService.getUserPermissions(userId);

    return {
      id: fullUser.id,
      username: fullUser.username,
      email: fullUser.email,
      fullName: fullUser.fullName,
      isSuperAdmin: fullUser.isSuperAdmin,
      isActive: fullUser.isActive,
      avatarUrl: fullUser.avatarUrl,
      userRoles: fullUser.userRoles,
      groups: fullUser.groups,
      departmentObj: fullUser.departmentObj,
      role: getEffectiveRole(fullUser),
      roles: getRoleNames(fullUser),
      _permissions: permissions,
    };
  }

  async serializeUser(user: User, done: (err: Error | null, user: any) => void): Promise<void> {
    try {
      done(null, await this.buildSessionPayload(user.id));
    } catch (err) {
      done(err as Error, null);
    }
  }

  async deserializeUser(payload: any, done: (err: Error | null, payload: any) => void): Promise<void> {
    try {
      const userId = typeof payload === "number" ? payload : payload?.id;
      if (!userId) {
        return done(null, payload);
      }

      done(null, await this.buildSessionPayload(userId));
    } catch (err) {
      done(err as Error, null);
    }
  }
}
