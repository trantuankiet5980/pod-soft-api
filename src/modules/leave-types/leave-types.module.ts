import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LeaveTypesService } from './leave-types.service';
import { LeaveTypesController } from './leave-types.controller';
import { LeaveType } from './entities/leave-type.entity';
import { LeavePolicy } from './entities/leave-policy.entity';
import { LeaveBalance } from './entities/leave-balance.entity';
import { LeaveTypeApprovalConfig } from './entities/leave-type-approval-config.entity';
import { LeaveTypeApprovalTarget } from './entities/leave-type-approval-target.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      LeaveType, 
      LeavePolicy, 
      LeaveBalance, 
      LeaveTypeApprovalConfig, 
      LeaveTypeApprovalTarget
    ])
  ],
  controllers: [LeaveTypesController],
  providers: [LeaveTypesService],
  exports: [LeaveTypesService],
})
export class LeaveTypesModule {}
