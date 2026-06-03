import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApprovalWorkflowsController } from './approval-workflows.controller';
import { ApprovalWorkflowsService } from './approval-workflows.service';
import { ApprovalWorkflow } from './entities/approval-workflow.entity';
import { ApprovalWorkflowStep } from './entities/approval-workflow-step.entity';
import { FinanceDocumentType } from '../finance-document-types/entities/finance-document-type.entity';
import { FinanceDocumentApprovalTarget } from '../finance-document-types/entities/finance-document-approval-target.entity';
import { Role } from '../authorization/entities/role.entity';
import { Department } from '../users/entities/department.entity';
import { LeaveType } from '../leave-types/entities/leave-type.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ApprovalWorkflow,
      ApprovalWorkflowStep,
      FinanceDocumentType,
      FinanceDocumentApprovalTarget,
      Role,
      Department,
      LeaveType,
    ]),
  ],
  controllers: [ApprovalWorkflowsController],
  providers: [ApprovalWorkflowsService]
})
export class ApprovalWorkflowsModule {}
