import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { NavItem } from './entities/nav-item.entity';
import { NavSection } from './entities/nav-section.entity';
import { CreateNavItemDto } from './dto/create-nav-item.dto';
import { UpdateNavItemDto } from './dto/update-nav-item.dto';
import { CreateNavSectionDto, UpdateNavSectionDto } from './dto/nav-section.dto';
import { Permission, SystemAction, SystemSite, AdminModule, StaffModule, SystemFeature } from '../authorization/entities/permission.entity';

@Injectable()
export class NavItemsService implements OnModuleInit {
  private readonly logger = new Logger(NavItemsService.name);

  constructor(
    @InjectRepository(NavItem)
    private navItemRepository: Repository<NavItem>,
    @InjectRepository(NavSection)
    private navSectionRepository: Repository<NavSection>,
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
  ) {}

  async onModuleInit() {
    try {
      const items = await this.navItemRepository.find();
      for (const item of items) {
        await this.syncPermissions(item);
      }
    } catch (err) {
      this.logger.error('Failed to sync permissions on startup:', err);
    }
  }

  async findAll(view?: 'manager' | 'employee'): Promise<NavItem[]> {
    return this.navItemRepository.find({
      where: view ? { view } : undefined,
      order: { position: 'ASC', id: 'ASC' },
    });
  }

  async findAllSections(view?: 'global' | 'manager' | 'employee'): Promise<NavSection[]> {
    return this.navSectionRepository.find({
      where: view ? { view } : undefined,
      order: { position: 'ASC', id: 'ASC' },
    });
  }

  async findOneSection(id: number): Promise<NavSection> {
    const section = await this.navSectionRepository.findOne({ where: { id } });
    if (!section) {
      throw new NotFoundException(`Nav section with id ${id} not found`);
    }
    return section;
  }

  async createSection(createDto: CreateNavSectionDto): Promise<NavSection> {
    let position = createDto.position;
    if (position === undefined) {
      const maxSection = await this.navSectionRepository.findOne({
        where: {},
        order: { position: 'DESC' },
      });
      position = maxSection ? (maxSection.position || 0) + 1 : 0;
    }

    const section = this.navSectionRepository.create({
      ...createDto,
      position,
      isActive: createDto.isActive ?? true,
    });

    return this.navSectionRepository.save(section);
  }

  async updateSection(id: number, updateDto: UpdateNavSectionDto): Promise<NavSection> {
    const section = await this.findOneSection(id);
    const oldKey = section.key;

    this.navSectionRepository.merge(section, updateDto);
    const saved = await this.navSectionRepository.save(section);

    if (updateDto.key && updateDto.key !== oldKey) {
      await this.navItemRepository.update({ sectionKey: oldKey }, { sectionKey: updateDto.key });
    }

    return saved;
  }

  async removeSection(id: number): Promise<void> {
    const section = await this.findOneSection(id);
    await this.navItemRepository.update({ sectionKey: section.key }, { sectionKey: null });
    const result = await this.navSectionRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Nav section with id ${id} not found`);
    }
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
    const saved = await this.navItemRepository.save(item);
    await this.syncPermissions(saved);
    return saved;
  }

  async update(id: number, updateDto: UpdateNavItemDto): Promise<NavItem> {
    const item = await this.findOne(id);
    const oldKey = item.key;
    const oldView = item.view;

    this.navItemRepository.merge(item, updateDto);
    const saved = await this.navItemRepository.save(item);

    // If key or view changed, delete old permissions
    if (oldKey !== saved.key || oldView !== saved.view) {
      const oldSite = oldView === 'manager' ? SystemSite.ADMIN : SystemSite.STAFF;
      const resolvedOldMod = this.resolveModule(oldKey, oldSite);
      if (resolvedOldMod !== -1) {
        await this.permissionRepository.delete({
          site: oldSite,
          module: resolvedOldMod,
        });
      }
    }

    await this.syncPermissions(saved);
    return saved;
  }

  async remove(id: number): Promise<void> {
    const item = await this.findOne(id);
    const result = await this.navItemRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Nav item with id ${id} not found`);
    }

    // Clean up permissions
    const site = item.view === 'manager' ? SystemSite.ADMIN : SystemSite.STAFF;
    const resolvedMod = this.resolveModule(item.key, site);
    if (resolvedMod !== -1) {
      await this.permissionRepository.delete({
        site,
        module: resolvedMod,
      });
    }
  }

  private generateKeyFromLabel(label: string): string {
    let str = label.toLowerCase();
    
    // Convert accented Vietnamese characters to normal ASCII
    str = str.replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g, "a");
    str = str.replace(/[èéẹẻẽêềếệểễ]/g, "e");
    str = str.replace(/[ìíịỉĩ]/g, "i");
    str = str.replace(/[òóọỏõôồốộổỗơờớợởỡ]/g, "o");
    str = str.replace(/[ùúụủũưừứựửữ]/g, "u");
    str = str.replace(/[ỳýỵỷỹ]/g, "y");
    str = str.replace(/đ/g, "d");
    
    // Normalize and remove remaining diacritics
    str = str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    // Replace non-alphanumeric characters with hyphen
    str = str.replace(/[^a-z0-9]/g, "-");
    
    // Replace multiple hyphens with single hyphen
    str = str.replace(/-+/g, "-");
    
    // Trim hyphens from start and end
    str = str.replace(/^-+|-+$/g, "");
    
    return str;
  }

  private getFeatureFromSubItem(sub: { label: string; href: string; feature?: string }): string {
    if (sub.feature) return sub.feature;
    if (!sub.href) return this.generateKeyFromLabel(sub.label);
    const segments = sub.href.split('/').filter(Boolean);
    return segments[segments.length - 1] || this.generateKeyFromLabel(sub.label);
  }

  private resolveModule(module: string, site: SystemSite): number {
    const modStr = module.toLowerCase();
    if (site === SystemSite.ADMIN) {
      switch (modStr) {
        case 'dashboard': return AdminModule.DASHBOARD;
        case 'operations': return AdminModule.OPERATION_CENTER;
        case 'orders': return AdminModule.ORDER_MANAGEMENT;
        case 'pnl': return AdminModule.PNL_MANAGEMENT;
        case 'cashflow': return AdminModule.CASH_FLOW;
        case 'assets': return AdminModule.ASSETS;
        case 'settings': return AdminModule.SETTING;
        case 'authorization': return AdminModule.SETTING;
        default: return -1;
      }
    } else {
      switch (modStr) {
        case 'orders-config': return StaffModule.ORDER;
        case 'cost-center': return StaffModule.COST_CENTER;
        case 'pnl-config': return StaffModule.PNL;
        case 'transactions': return StaffModule.TRANSACTIONS;
        default: return -1;
      }
    }
  }

  private resolveFeature(feature: string): SystemFeature {
    const featStr = feature.toLowerCase();
    switch (featStr) {
      case 'default': return SystemFeature.DEFAULT;
      case 'trello': return SystemFeature.TRELLO;
      case 'team': return SystemFeature.MS_TEAM;
      case 'dashboard': return SystemFeature.ASSET_DASHBOARD;
      case 'assets': return SystemFeature.ASSET_TYPE;
      case 'employee': return SystemFeature.EMPLOYEE_MANAGEMENT;
      case 'roles': return SystemFeature.ROLES;
      case 'groups': return SystemFeature.GROUPS;
      case 'assignment': return SystemFeature.ASSIGNMENT;
      case 'permissions': return SystemFeature.ROLES;
      case 'stores': return SystemFeature.PLATFORM_MANAGEMENT;
      case 'accounts': return SystemFeature.DESTINATION_ACCOUNTS;
      case 'dashboard-layout': return SystemFeature.DASHBOARD_LAYOUT;
      case 'navigation': return SystemFeature.NAVIGATION_MENU;
      case 'system-logs': return SystemFeature.AUDIT_REPORT;
      case 'organization-chart': return SystemFeature.ORGANIZATION_CHART;
      default: return SystemFeature.DEFAULT;
    }
  }

  private async syncPermissions(navItem: NavItem): Promise<void> {
    const site = navItem.view === 'manager' ? SystemSite.ADMIN : SystemSite.STAFF;
    const resolvedMod = this.resolveModule(navItem.key, site);
    if (resolvedMod === -1) {
      return;
    }

    // Collect expected features
    const expectedFeatures = new Set<string>();
    if (navItem.subItems && navItem.subItems.length > 0) {
      for (const sub of navItem.subItems) {
        const feature = this.getFeatureFromSubItem(sub);
        expectedFeatures.add(feature);
      }
    } else {
      expectedFeatures.add('default');
    }

    // Get current permissions for this module
    const currentPermissions = await this.permissionRepository.find({
      where: { site, module: resolvedMod }
    });

    // Map expected features to enum values
    const expectedFeatureEnums = new Map<SystemFeature, string>();
    for (const feat of expectedFeatures) {
      expectedFeatureEnums.set(this.resolveFeature(feat), feat);
    }

    const currentFeatureEnums = new Set(currentPermissions.map(p => p.feature));

    // Identify changes
    const featuresToAdd = [...expectedFeatureEnums.keys()].filter(f => !currentFeatureEnums.has(f));
    const featuresToRemove = [...currentFeatureEnums].filter(f => !expectedFeatureEnums.has(f));

    // Add new permissions (VIEW, CREATE, EDIT, DELETE)
    const actions = [
      SystemAction.VIEW,
      SystemAction.CREATE,
      SystemAction.EDIT,
      SystemAction.DELETE,
    ];
    const newPerms: Permission[] = [];

    for (const featureEnum of featuresToAdd) {
      const featureStr = expectedFeatureEnums.get(featureEnum)!;
      let displayLabel = navItem.label;
      if (featureStr !== 'default' && navItem.subItems) {
        const sub = navItem.subItems.find(s => (s.feature || this.generateKeyFromLabel(s.label)) === featureStr);
        if (sub) {
          displayLabel = `${navItem.label} (${sub.label})`;
        }
      }

      for (const action of actions) {
        let actionStr = '';
        switch (action) {
          case SystemAction.VIEW: actionStr = 'View'; break;
          case SystemAction.CREATE: actionStr = 'Create'; break;
          case SystemAction.EDIT: actionStr = 'Edit'; break;
          case SystemAction.DELETE: actionStr = 'Delete'; break;
        }
        const description = `${actionStr} ${displayLabel}`;
        const perm = this.permissionRepository.create({
          site,
          module: resolvedMod,
          feature: featureEnum,
          action,
          description,
        });
        newPerms.push(perm);
      }
    }

    if (newPerms.length > 0) {
      await this.permissionRepository.save(newPerms);
    }

    // Remove old features
    if (featuresToRemove.length > 0) {
      await this.permissionRepository.delete({
        site,
        module: resolvedMod,
        feature: In(featuresToRemove),
      });
    }
  }

  async reorder(ids: number[]): Promise<void> {
    await this.navItemRepository.manager.transaction(async (entityManager) => {
      for (let i = 0; i < ids.length; i++) {
        await entityManager.update(NavItem, ids[i], { position: i });
      }
    });
  }

  async reorderSections(ids: number[]): Promise<void> {
    await this.navSectionRepository.manager.transaction(async (entityManager) => {
      for (let i = 0; i < ids.length; i++) {
        await entityManager.update(NavSection, ids[i], { position: i });
      }
    });
  }
}
