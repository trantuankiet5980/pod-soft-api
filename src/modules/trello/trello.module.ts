import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { CacheModule } from "@nestjs/cache-manager";
import { TrelloService } from "./trello.service";
import { TrelloController } from "./trello.controller";

@Module({
  imports: [
    ConfigModule,
    CacheModule.register({
      ttl: 120 * 1000, // default 2 phút (ms) — override per-key trong service
      max: 100, // tối đa 100 entries trong memory
    }),
  ],
  providers: [TrelloService],
  controllers: [TrelloController],
  exports: [TrelloService],
})
export class TrelloModule {}
