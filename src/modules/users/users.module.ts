import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UsersService } from "./users.service";
import { UsersController } from "./users.controller";
import { User } from "./entities/user.entity";
import { ActivityLog } from "./entities/activity-log.entity";
import { UserNavPreference } from "./entities/user-nav-preference.entity";

@Module({
  imports: [TypeOrmModule.forFeature([User, ActivityLog, UserNavPreference])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
