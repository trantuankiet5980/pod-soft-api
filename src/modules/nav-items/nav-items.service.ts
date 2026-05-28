import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NavItem } from './entities/nav-item.entity';
import { CreateNavItemDto } from './dto/create-nav-item.dto';
import { UpdateNavItemDto } from './dto/update-nav-item.dto';

@Injectable()
export class NavItemsService {
  constructor(
    @InjectRepository(NavItem)
    private navItemRepository: Repository<NavItem>,
  ) {}

  async findAll(view?: 'manager' | 'employee'): Promise<NavItem[]> {
    return this.navItemRepository.find({
      where: view ? { view } : undefined,
      order: { position: 'ASC', id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<NavItem> {
    const item = await this.navItemRepository.findOne({ where: { id } });
    if (!item) {
      throw new NotFoundException(`Nav item with id ${id} not found`);
    }
    return item;
  }

  async create(createDto: CreateNavItemDto): Promise<NavItem> {
    let position = createDto.position;
    if (position === undefined) {
      const maxItem = await this.navItemRepository.findOne({ // NotFoundException is not required here
        where: { view: createDto.view },
        order: { position: 'DESC' },
      });
      position = maxItem ? (maxItem.position || 0) + 1 : 0;
    }
    const item = this.navItemRepository.create({
      ...createDto,
      position,
    });
    return this.navItemRepository.save(item);
  }

  async update(id: number, updateDto: UpdateNavItemDto): Promise<NavItem> {
    const item = await this.findOne(id);
    this.navItemRepository.merge(item, updateDto);
    return this.navItemRepository.save(item);
  }

  async remove(id: number): Promise<void> {
    const result = await this.navItemRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Nav item with id ${id} not found`);
    }
  }

  async reorder(ids: number[]): Promise<void> {
    await this.navItemRepository.manager.transaction(async (entityManager) => {
      for (let i = 0; i < ids.length; i++) {
        await entityManager.update(NavItem, ids[i], { position: i });
      }
    });
  }
}
