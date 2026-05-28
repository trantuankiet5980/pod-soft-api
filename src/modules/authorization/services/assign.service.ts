import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole } from '../entities/user-role.entity';
import { GroupRole } from '../entities/group-role.entity';
import { User } from '../../users/entities/user.entity';

export interface AssignmentResponseItem {
  id: string; // "user_1" or "group_2"
  roleName: string;
  assigneeName: string;
  assigneeType: 'User' | 'Group';
  assignedAt: string;
  assignedBy: string;
}

@Injectable()
export class AssignService {
  constructor(
    @InjectRepository(UserRole) private userRoleRepository: Repository<UserRole>,
    @InjectRepository(GroupRole) private groupRoleRepository: Repository<GroupRole>,
    @InjectRepository(User) private userRepository: Repository<User>,
  ) {}

  async getAllAssignments(): Promise<AssignmentResponseItem[]> {
    const userRoles = await this.userRoleRepository.find({
      relations: ['user', 'role', 'assignedBy'],
      order: { assignedAt: 'DESC' },
    });

    const groupRoles = await this.groupRoleRepository.find({
      relations: ['group', 'role', 'assignedBy'],
      order: { assignedAt: 'DESC' },
    });

    const userAssignments: AssignmentResponseItem[] = userRoles
      .filter(ur => ur.user != null && ur.role != null)
      .map(ur => ({
        id: `user_${ur.userId}_${ur.roleId}`,
        roleName: ur.role.name,
        assigneeName: ur.user.fullName || ur.user.username,
        assigneeType: 'User',
        assignedAt: ur.assignedAt.toISOString(),
        assignedBy: ur.assignedBy ? (ur.assignedBy.fullName || ur.assignedBy.username) : 'System',
      }));

    const groupAssignments: AssignmentResponseItem[] = groupRoles
      .filter(gr => gr.group != null && gr.role != null)
      .map(gr => ({
        id: `group_${gr.groupId}_${gr.roleId}`,
        roleName: gr.role.name,
        assigneeName: gr.group.name,
        assigneeType: 'Group',
        assignedAt: gr.assignedAt.toISOString(),
        assignedBy: gr.assignedBy ? (gr.assignedBy.fullName || gr.assignedBy.username) : 'System',
      }));

    // Combine and sort by assignedAt desc
    const combined = [...userAssignments, ...groupAssignments];
    combined.sort((a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime());

    return combined;
  }

  async assignUsersToRole(roleId: number, userIds: number[], assignedById: number): Promise<void> {
    if (!userIds || userIds.length === 0) return;
    
    const entities = userIds.map(userId => this.userRoleRepository.create({
      userId,
      roleId,
      assignedById,
    }));

    // Use save to trigger entity lifecycle (including default dates if needed) or just insert.
    // upsert is safer if it already exists, but TypeORM doesn't support easy bulk upsert without conflict target config.
    // Let's do simple save with chunking or loop.
    for (const entity of entities) {
      const exists = await this.userRoleRepository.findOne({ where: { userId: entity.userId, roleId: entity.roleId } });
      if (!exists) {
        await this.userRoleRepository.save(entity);
      }
    }
  }

  async removeUsersFromRole(roleId: number, userIds: number[]): Promise<void> {
    if (!userIds || userIds.length === 0) return;
    for (const userId of userIds) {
      await this.userRoleRepository.delete({ userId, roleId });
    }
  }

  async updateUsersForRole(roleId: number, userIds: number[], assignedById: number): Promise<void> {
    const currentUsers = await this.userRoleRepository.find({ where: { roleId }, select: ['userId'] });
    const currentUserIds = currentUsers.map(u => u.userId);

    const toRemove = currentUserIds.filter(id => !userIds.includes(id));
    const toAdd = userIds.filter(id => !currentUserIds.includes(id));

    if (toRemove.length > 0) {
      await this.removeUsersFromRole(roleId, toRemove);
    }
    if (toAdd.length > 0) {
      await this.assignUsersToRole(roleId, toAdd, assignedById);
    }
  }

  async assignGroupsToRole(roleId: number, groupIds: number[], assignedById: number): Promise<void> {
    if (!groupIds || groupIds.length === 0) return;
    
    const entities = groupIds.map(groupId => this.groupRoleRepository.create({
      groupId,
      roleId,
      assignedById,
    }));

    for (const entity of entities) {
      const exists = await this.groupRoleRepository.findOne({ where: { groupId: entity.groupId, roleId: entity.roleId } });
      if (!exists) {
        await this.groupRoleRepository.save(entity);
      }
    }
  }

  async removeGroupsFromRole(roleId: number, groupIds: number[]): Promise<void> {
    if (!groupIds || groupIds.length === 0) return;
    for (const groupId of groupIds) {
      await this.groupRoleRepository.delete({ groupId, roleId });
    }
  }

  async updateGroupsForRole(roleId: number, groupIds: number[], assignedById: number): Promise<void> {
    const currentGroups = await this.groupRoleRepository.find({ where: { roleId }, select: ['groupId'] });
    const currentGroupIds = currentGroups.map(g => g.groupId);

    const toRemove = currentGroupIds.filter(id => !groupIds.includes(id));
    const toAdd = groupIds.filter(id => !currentGroupIds.includes(id));

    if (toRemove.length > 0) {
      await this.removeGroupsFromRole(roleId, toRemove);
    }
    if (toAdd.length > 0) {
      await this.assignGroupsToRole(roleId, toAdd, assignedById);
    }
  }
}
