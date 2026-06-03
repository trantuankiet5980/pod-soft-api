import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FinanceDocumentTypesService } from './finance-document-types.service';
import { FinanceDocumentTypesController } from './finance-document-types.controller';
import { FinanceDocumentType } from './entities/finance-document-type.entity';
import { FinanceDocumentApprovalTarget } from './entities/finance-document-approval-target.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([FinanceDocumentType, FinanceDocumentApprovalTarget])
  ],
  controllers: [FinanceDocumentTypesController],
  providers: [FinanceDocumentTypesService],
  exports: [FinanceDocumentTypesService],
})
export class FinanceDocumentTypesModule {}
