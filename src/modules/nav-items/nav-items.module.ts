import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NavItemsService } from './nav-items.service';
import { NavItemsController } from './nav-items.controller';
import { NavItem } from './entities/nav-item.entity';

@Module({
  imports: [TypeOrmModule.forFeature([NavItem])],
  controllers: [NavItemsController],
  providers: [NavItemsService],
})
export class NavItemsModule {}
