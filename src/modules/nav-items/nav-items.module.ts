import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NavItemsService } from './nav-items.service';
import { NavItemsController } from './nav-items.controller';
import { NavItem } from './entities/nav-item.entity';
import { NavSection } from './entities/nav-section.entity';
import { Permission } from '../authorization/entities/permission.entity';

@Module({
  imports: [TypeOrmModule.forFeature([NavItem, NavSection, Permission])],
  controllers: [NavItemsController],
  providers: [NavItemsService],
})
export class NavItemsModule {}
