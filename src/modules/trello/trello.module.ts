import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { TrelloService } from "./trello.service";
import { TrelloController } from "./trello.controller";

@Module({
  imports: [ConfigModule],
  providers: [TrelloService],
  controllers: [TrelloController],
  exports: [TrelloService],
})
export class TrelloModule {}
