import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FinanceDocumentsService } from './finance-documents.service';
import { FinanceDocumentsController } from './finance-documents.controller';
import { FinanceDocument } from './entities/finance-document.entity';
import { FinanceDocumentDecision } from './entities/finance-document-decision.entity';
import { FinanceDocumentAttachment } from './entities/finance-document-attachment.entity';
import { FinanceDocumentType } from '../finance-document-types/entities/finance-document-type.entity';
import { FinanceDocumentApprovalTarget } from '../finance-document-types/entities/finance-document-approval-target.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FinanceDocument, 
      FinanceDocumentDecision, 
      FinanceDocumentAttachment,
      FinanceDocumentType,
      FinanceDocumentApprovalTarget
    ])
  ],
  controllers: [FinanceDocumentsController],
  providers: [FinanceDocumentsService],
  exports: [FinanceDocumentsService],
})
export class FinanceDocumentsModule {}
