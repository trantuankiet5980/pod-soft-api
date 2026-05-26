import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UserLayoutConfig } from "./entities/user-layout-config.entity";
import { UserLayoutHistory } from "./entities/user-layout-history.entity";
import { LayoutConfigController } from "./layout-config.controller";
import { LayoutConfigService } from "./layout-config.service";

@Module({
  imports: [TypeOrmModule.forFeature([UserLayoutConfig, UserLayoutHistory])],
  controllers: [LayoutConfigController],
  providers: [LayoutConfigService],
})
export class LayoutConfigModule {}
