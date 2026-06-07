import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContractsController } from './contracts.controller';
import { ContractsService } from './contracts.service';
import { DocumentService } from './document.service';
import { ContractExpiryCron } from './cron/contract-expiry.cron';
import { Contract } from './entities/contract.entity';
import { ContractAnnex } from './entities/contract-annex.entity';
import { GeneratedDocument } from './entities/generated-document.entity';
import { EmployeeChangeHistory } from '../employees/entities/employee-change-history.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Contract, ContractAnnex, GeneratedDocument, EmployeeChangeHistory]),
  ],
  controllers: [ContractsController],
  providers: [ContractsService, DocumentService, ContractExpiryCron],
  exports: [ContractsService],
})
export class ContractsModule {}
