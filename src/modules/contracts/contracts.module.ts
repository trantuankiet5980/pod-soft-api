import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContractsController } from './contracts.controller';
import { ContractsService } from './contracts.service';
import { DocumentService } from './document.service';
import { ContractExpiryCron } from './cron/contract-expiry.cron';
import { Contract } from './entities/contract.entity';
import { ContractAnnex } from './entities/contract-annex.entity';
import { GeneratedDocument } from './entities/generated-document.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { EmployeeChangeHistory } from '../audit/entities/employee-change-history.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Contract, ContractAnnex, GeneratedDocument, AuditLog, EmployeeChangeHistory]),
  ],
  controllers: [ContractsController],
  providers: [ContractsService, DocumentService, ContractExpiryCron],
  exports: [ContractsService],
})
export class ContractsModule {}
