import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ImportHistoryService } from "./import-history.service";
import { ImportHistoryController } from "./import-history.controller";
import { ImportHistory } from "./entities/import-history.entity";

@Module({
  imports: [TypeOrmModule.forFeature([ImportHistory])],
  controllers: [ImportHistoryController],
  providers: [ImportHistoryService],
  exports: [ImportHistoryService],
})
export class ImportHistoryModule {}
