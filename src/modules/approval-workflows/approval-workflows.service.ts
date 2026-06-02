import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { ApprovalWorkflow } from './entities/approval-workflow.entity';
import { ApprovalWorkflowStep } from './entities/approval-workflow-step.entity';
import { FinanceDocumentType } from '../finance-document-types/entities/finance-document-type.entity';
import { FinanceDocumentApprovalTarget } from '../finance-document-types/entities/finance-document-approval-target.entity';
import { Role } from '../authorization/entities/role.entity';
import { Department } from '../users/entities/department.entity';
import { LeaveType } from '../leave-types/entities/leave-type.entity';
import {
  REQUEST_VOUCHER_CATALOG_TREE,
  FINANCE_CATALOG_BY_BASE_KIND,
  REQUEST_CREATOR_ROLES,
  VOUCHER_CREATOR_ROLES,
  isCatalogCodeSafe,
  isApprovalCatalogCode,
  CatalogNode,
} from './constants';
import { FinanceDocCategory } from '../finance-documents/enums/finance-doc-category.enum';
import { FinanceBaseKind } from '../finance-documents/enums/finance-base-kind.enum';
import { FinanceApprovalTargetType } from '../finance-documents/enums/finance-approval-target-type.enum';

const FIXED_PARENT_CODES = ["REQUEST", "LEAVE_REQUEST", "PROPOSAL", "VOUCHER"];

function isFinanceParentCode(parentCode?: string | null) {
  return parentCode === "PROPOSAL" || parentCode === "VOUCHER";
}

function getFinanceCategoryForParent(parentCode: string) {
  return parentCode === "PROPOSAL"
    ? FinanceDocCategory.EXPENSE
    : FinanceDocCategory.EXPENSE;
}

function getDefaultCreatorRoles(parentCode: string) {
  return parentCode === "PROPOSAL"
    ? REQUEST_CREATOR_ROLES
    : VOUCHER_CREATOR_ROLES;
}

@Injectable()
export class ApprovalWorkflowsService {
  constructor(
    @InjectRepository(ApprovalWorkflow)
    private readonly wfRepo: Repository<ApprovalWorkflow>,
    @InjectRepository(ApprovalWorkflowStep)
    private readonly stepRepo: Repository<ApprovalWorkflowStep>,
    @InjectRepository(FinanceDocumentType)
    private readonly fdTypeRepo: Repository<FinanceDocumentType>,
    @InjectRepository(FinanceDocumentApprovalTarget)
    private readonly fdTargetRepo: Repository<FinanceDocumentApprovalTarget>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(Department)
    private readonly deptRepo: Repository<Department>,
    @InjectRepository(LeaveType)
    private readonly leaveTypeRepo: Repository<LeaveType>,
    private readonly dataSource: DataSource,
  ) {}

  async getConfigData() {
    const workflows = await this.wfRepo.find({
      relations: ['steps'],
      order: { parentCode: 'ASC', sortOrder: 'ASC', name: 'ASC' }
    });
    // Sort steps inside TS just to be sure
    workflows.forEach(w => {
      w.steps.sort((a, b) => a.step - b.step);
    });

    const financeTypes = await this.fdTypeRepo.find({
      relations: ['approvalTargets'],
      order: { category: 'ASC', name: 'ASC' }
    });

    const leaveTypes = await this.leaveTypeRepo.find({
      order: { name: 'ASC' }
    });

    const roles = await this.roleRepo.find({
      order: { name: 'ASC' }
    });

    const departments = await this.deptRepo.find({
      where: { isDeleted: false },
      order: { name: 'ASC' }
    });

    // In CRM there's no strict department<->roles mapping by default for this config.
    // We mock it for the FE config builder format, or let FE just use all roles.
    const departmentOptions = departments.map(d => ({
      id: String(d.id),
      code: String(d.id),
      name: d.name,
      roleCodes: roles.map(r => r.name) // Allow any role per department
    }));

    const roleOptions = roles.map(r => ({
      code: r.name,
      name: r.description || r.name,
      isActive: true,
      isSystem: true
    }));

    return {
      catalogTree: this.buildCatalogTree({ workflows, financeTypes, leaveTypes }),
      workflows: workflows.map(w => ({
        ...w,
        steps: w.steps.map(s => ({
          ...s,
          departmentId: s.departmentId ? String(s.departmentId) : null
        }))
      })),
      financeTypes,
      leaveTypes,
      roles: roleOptions,
      departments: departmentOptions,
    };
  }

  private buildCatalogTree(params: {
    workflows: ApprovalWorkflow[];
    financeTypes: FinanceDocumentType[];
    leaveTypes: LeaveType[];
  }) {
    const requestLeaves = params.workflows
      .filter((w) => w.parentCode === "REQUEST")
      .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
      .map((w) => ({ code: w.catalogCode, label: w.name, isActive: w.isActive, kind: "LEAF" as const }));

    const leaveLeaves = params.leaveTypes
      .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.name.localeCompare(b.name))
      .map((type) => ({ code: type.code, label: type.name, isActive: type.isActive, kind: "LEAF" as const }));

    const proposalLeaves = params.financeTypes
      .filter((type) => type.baseKind && type.baseKind.endsWith('REQUEST'))
      .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.name.localeCompare(b.name))
      .map((type) => ({ code: type.catalogCode || type.code, label: type.name, isActive: type.isActive, kind: "LEAF" as const }));

    const voucherLeaves = params.financeTypes
      .filter((type) => type.baseKind && type.baseKind.endsWith('VOUCHER'))
      .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.name.localeCompare(b.name))
      .map((type) => ({ code: type.catalogCode || type.code, label: type.name, isActive: type.isActive, kind: "LEAF" as const }));

    return {
      ...REQUEST_VOUCHER_CATALOG_TREE,
      children: [
        {
          code: "REQUEST",
          label: "Requests",
          kind: "GROUP" as const,
          children: [
            { code: "LEAVE_REQUEST", label: "Leave Requests", kind: "GROUP" as const, children: leaveLeaves },
            ...requestLeaves,
          ],
        },
        {
          code: "FINANCE",
          label: "Finance",
          kind: "GROUP" as const,
          children: [
            { code: "PROPOSAL", label: "Proposals", kind: "GROUP" as const, children: proposalLeaves },
            { code: "VOUCHER", label: "Vouchers", kind: "GROUP" as const, children: voucherLeaves },
          ],
        },
      ],
    };
  }

  async updateConfig(data: any) {
    const { catalogCode, name, description, isActive, creatorRoles, parentCode, reportType, baseKind, requiredApprovalCount, steps } = data;

    if (!isApprovalCatalogCode(catalogCode)) throw new BadRequestException("Invalid catalog code");

    let workflow = await this.wfRepo.findOne({ where: { catalogCode } });
    
    await this.dataSource.transaction(async manager => {
      // Upsert Workflow
      if (!workflow) {
        workflow = this.wfRepo.create({ catalogCode, name, parentCode, reportType, description, isActive, requiredApprovalCount });
      } else {
        workflow.name = name ?? workflow.name;
        workflow.description = description ?? workflow.description;
        workflow.isActive = isActive ?? workflow.isActive;
        workflow.requiredApprovalCount = requiredApprovalCount ?? workflow.requiredApprovalCount;
      }
      workflow = await manager.save(workflow);

      // Delete old steps
      await manager.delete(ApprovalWorkflowStep, { workflowId: workflow.id });

      // Create new steps
      const stepEntities = (steps || []).map((step: any, index: number) => {
        return manager.create(ApprovalWorkflowStep, {
          workflowId: workflow!.id,
          step: Number(step.step || index + 1),
          targetType: step.targetType,
          roles: Array.isArray(step.roles) ? step.roles : [],
          departmentId: step.departmentId ? Number(step.departmentId) : null,
          required: step.required !== false
        });
      });
      await manager.save(stepEntities);

      // Sync Finance Type if needed
      if (isFinanceParentCode(parentCode || workflow.parentCode)) {
        await this.syncFinanceTypeFromWorkflow(manager, {
          catalogCode,
          parentCode: (parentCode || workflow.parentCode) as "PROPOSAL" | "VOUCHER",
          baseKind, name, description, isActive, creatorRoles, workflow
        });
      }
    });

    return await this.wfRepo.findOne({ where: { catalogCode }, relations: ['steps'] });
  }

  async createConfig(data: any) {
    const { parentCode, catalogCode, name, description, creatorRoles, baseKind, reportType } = data;
    const normalizedCode = String(catalogCode || "").trim().toUpperCase();

    if (!FIXED_PARENT_CODES.includes(parentCode)) throw new BadRequestException("Invalid parent code");
    if (!isCatalogCodeSafe(normalizedCode)) throw new BadRequestException("Invalid catalog code formatting");
    if (!name?.trim()) throw new BadRequestException("Name is required");

    const existingWf = await this.wfRepo.findOne({ where: { catalogCode: normalizedCode } });
    const existingFd = await this.fdTypeRepo.findOne({ where: [{ code: normalizedCode }, { catalogCode: normalizedCode }] });

    if (existingWf || existingFd) throw new BadRequestException("Code already exists");

    const defaultSteps = isFinanceParentCode(parentCode)
      ? [
          { step: 1, targetType: "DIRECT_MANAGER", roles: [], required: true },
          { step: 2, targetType: "ROLE", roles: ["ACCOUNTANT"], required: true },
        ]
      : [
          { step: 1, targetType: "DIRECT_MANAGER", roles: [], required: true },
          { step: 2, targetType: "ROLE", roles: ["HR_MANAGER"], required: true },
        ];

    let workflow: ApprovalWorkflow = null as any;

    await this.dataSource.transaction(async manager => {
      workflow = manager.create(ApprovalWorkflow, {
        catalogCode: normalizedCode,
        parentCode,
        reportType: parentCode === "REQUEST" ? reportType || "NOTE" : null,
        name: name.trim(),
        description,
        isActive: true,
        requiredApprovalCount: defaultSteps.length,
      });
      workflow = await manager.save(workflow);

      const stepEntities = defaultSteps.map(s => manager.create(ApprovalWorkflowStep, {
        workflowId: workflow.id,
        step: s.step,
        targetType: s.targetType,
        roles: s.roles,
        departmentId: null,
        required: s.required
      }));
      await manager.save(stepEntities);

      if (isFinanceParentCode(parentCode)) {
        await this.syncFinanceTypeFromWorkflow(manager, {
          catalogCode: normalizedCode,
          parentCode: parentCode as "PROPOSAL" | "VOUCHER",
          baseKind, name, description, isActive: true, creatorRoles, workflow
        });
      }

      if (parentCode === 'LEAVE_REQUEST') {
        const leaveType = manager.create(LeaveType, {
          code: normalizedCode,
          name: name.trim(),
          approvalCatalogCode: normalizedCode,
          defaultDays: 0,
          isPaid: true,
          isActive: true
        });
        await manager.save(leaveType);
      }
    });

    return workflow;
  }

  async deleteConfig(catalogCode: string) {
    if (!isCatalogCodeSafe(catalogCode)) throw new BadRequestException("Invalid catalog code");

    const workflow = await this.wfRepo.findOne({ where: { catalogCode } });
    const financeType = await this.fdTypeRepo.findOne({ where: { catalogCode } });
    const leaveType = await this.leaveTypeRepo.findOne({ where: { code: catalogCode } });

    if (!workflow && !financeType && !leaveType) throw new NotFoundException("Not found");
    if (workflow?.isSystem) throw new BadRequestException("Cannot delete system items");

    await this.dataSource.transaction(async manager => {
      if (financeType) {
        await manager.delete(FinanceDocumentType, { id: financeType.id });
      }
      if (leaveType) {
        await manager.delete(LeaveType, { id: leaveType.id });
      }
      if (workflow) {
        await manager.delete(ApprovalWorkflow, { id: workflow.id });
      }
    });

    return { success: true };
  }

  private async syncFinanceTypeFromWorkflow(manager: any, params: any) {
    const category = getFinanceCategoryForParent(params.parentCode);
    const baseKind = params.baseKind || (FINANCE_CATALOG_BY_BASE_KIND as any)[params.catalogCode] || (category === FinanceDocCategory.EXPENSE ? FinanceBaseKind.PAYMENT_REQUEST : FinanceBaseKind.PAYMENT_VOUCHER);
    
    // Convert targets (hacky legacy adapter for Finance system)
    const targets = params.workflow.steps || [];
    
    const creatorRoles = Array.isArray(params.creatorRoles) && params.creatorRoles.length > 0
      ? params.creatorRoles
      : getDefaultCreatorRoles(params.parentCode);

    let existing = await manager.findOne(FinanceDocumentType, {
      where: [ { catalogCode: params.catalogCode }, { baseKind, catalogCode: null } ]
    });

    if (existing) {
      await manager.delete(FinanceDocumentApprovalTarget, { typeId: existing.id });
      existing.catalogCode = params.catalogCode;
      existing.name = params.name?.trim() || params.workflow.name;
      existing.description = params.description?.trim() || null;
      existing.category = category;
      existing.baseKind = baseKind;
      existing.creatorRoles = creatorRoles;
      existing.requiredApprovalCount = params.workflow.requiredApprovalCount;
      existing.isActive = params.isActive ?? params.workflow.isActive;
      await manager.save(existing);
    } else {
      existing = manager.create(FinanceDocumentType, {
        code: params.catalogCode,
        catalogCode: params.catalogCode,
        name: params.name?.trim() || params.workflow.name,
        description: params.description?.trim() || null,
        category,
        baseKind,
        creatorRoles,
        requiredApprovalCount: params.workflow.requiredApprovalCount,
        isActive: params.isActive ?? params.workflow.isActive,
      });
      existing = await manager.save(existing);
    }

    // Save targets
    const targetEntities = targets.map((t: any) => manager.create(FinanceDocumentApprovalTarget, {
      typeId: existing.id,
      targetType: t.targetType === 'DIRECT_MANAGER' ? FinanceApprovalTargetType.DIRECT_MANAGER : FinanceApprovalTargetType.ROLE,
      role: t.targetType === 'ROLE' && t.roles?.length ? t.roles[0] : null
    }));
    if (targetEntities.length) {
      await manager.save(targetEntities);
    }
  }
}
