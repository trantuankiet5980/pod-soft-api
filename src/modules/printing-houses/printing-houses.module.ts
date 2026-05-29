import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { PrintingHouse } from "./entities/printing-house.entity";
import { ContactEntry } from "./entities/contact-entry.entity";
import { ContactPerson } from "./entities/contact-person.entity";
import { DocumentLink } from "./entities/document-link.entity";
import { PerformanceRating } from "./entities/performance-rating.entity";
import { PrintingHousesService } from "./printing-houses.service";
import { PrintingHousesController, PrintingHousesStatsController } from "./printing-houses.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PrintingHouse,
      ContactEntry,
      ContactPerson,
      DocumentLink,
      PerformanceRating,
    ]),
  ],
  controllers: [PrintingHousesController, PrintingHousesStatsController],
  providers: [PrintingHousesService],
  exports: [PrintingHousesService],
})
export class PrintingHousesModule {}
