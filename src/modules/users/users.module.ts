import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UsersService } from "./users.service";
import { UsersController } from "./users.controller";
import { DepartmentsController } from "./departments.controller";
import { DepartmentsService } from "./departments.service";
import { User } from "./entities/user.entity";
import { ActivityLog } from "./entities/activity-log.entity";
import { UserNavPreference } from "./entities/user-nav-preference.entity";
import { Department } from "./entities/department.entity";
import { SystemLogsModule } from "../system-logs/system-logs.module";

@Module({
  imports: [TypeOrmModule.forFeature([User, ActivityLog, UserNavPreference, Department]), SystemLogsModule],
  controllers: [UsersController, DepartmentsController],
  providers: [UsersService, DepartmentsService],
  exports: [UsersService],
})
export class UsersModule { }
