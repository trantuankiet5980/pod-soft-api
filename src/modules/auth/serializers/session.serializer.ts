import { PassportSerializer } from "@nestjs/passport";
import { Injectable } from "@nestjs/common";
import { UsersService } from "../../users/users.service";
import { User } from "../../users/entities/user.entity";

@Injectable()
export class SessionSerializer extends PassportSerializer {
  constructor(private readonly usersService: UsersService) {
    super();
  }

  serializeUser(user: User, done: (err: Error | null, user: any) => void): void {
    done(null, user.id);
  }

  async deserializeUser(userId: number, done: (err: Error | null, payload: any) => void): Promise<void> {
    try {
      const user = await this.usersService.findOneOrFail(userId);
      done(null, user);
    } catch (err) {
      done(err as Error, null);
    }
  }
}
