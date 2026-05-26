import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AssetsService } from "./assets.service";
import { AssetsController } from "./assets.controller";
import { AssetCategoriesController } from "./asset-categories.controller";
import { Asset } from "./entities/asset.entity";
import { AssetCategory } from "./entities/asset-category.entity";
import { AssetHistory } from "./entities/asset-history.entity";
import { AssetAssignment } from "./entities/asset-assignment.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Asset, AssetCategory, AssetHistory, AssetAssignment])],
  controllers: [AssetsController, AssetCategoriesController],
  providers: [AssetsService],
  exports: [AssetsService],
})
export class AssetsModule {}
