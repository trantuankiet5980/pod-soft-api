import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AssetsService } from "./assets.service";
import { AssetsController } from "./assets.controller";
import { Asset } from "./entities/asset.entity";
import { AssetItem } from "./entities/asset-item.entity";
import { AssetHistory } from "./entities/asset-history.entity";
import { AssetAssignment } from "./entities/asset-assignment.entity";
import { AssetSubcategory } from "./entities/asset-subcategory.entity";
import { SubcategoriesService } from "./subcategories.service";
import { SubcategoriesController } from "./subcategories.controller";

@Module({
  imports: [TypeOrmModule.forFeature([Asset, AssetItem, AssetHistory, AssetAssignment, AssetSubcategory])],
  controllers: [SubcategoriesController, AssetsController],
  providers: [AssetsService, SubcategoriesService],
  exports: [AssetsService, SubcategoriesService],
})
export class AssetsModule {}
