import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FinanceDocument } from './entities/finance-document.entity';
import { FinanceDocumentDecision } from './entities/finance-document-decision.entity';
import { FinanceDocumentType } from '../finance-document-types/entities/finance-document-type.entity';
import { CreateFinanceDocumentDto, UpdateFinanceDocumentDto, ApproveFinanceDocumentDto } from './dto/finance-document.dto';
import { FinanceDocStatus } from './enums/finance-doc-status.enum';

@Injectable()
export class FinanceDocumentsService {
  constructor(
    @InjectRepository(FinanceDocument)
    private documentRepository: Repository<FinanceDocument>,
    @InjectRepository(FinanceDocumentDecision)
    private decisionRepository: Repository<FinanceDocumentDecision>,
    @InjectRepository(FinanceDocumentType)
    private typeRepository: Repository<FinanceDocumentType>,
  ) {}

  async create(userId: number, createDto: CreateFinanceDocumentDto): Promise<FinanceDocument> {
    const docType = await this.typeRepository.findOne({
      where: { id: createDto.typeId },
      relations: ['approvalTargets']
    });

    if (!docType) {
      throw new NotFoundException('Document Type not found');
    }

    const document = this.documentRepository.create({
      userId,
      createdBy: userId,
      ...createDto,
      status: FinanceDocStatus.SUBMITTED,
      submittedAt: new Date(),
      requiredApprovalCountSnapshot: docType.requiredApprovalCount,
      approvalTargetsSnapshot: docType.approvalTargets.map(t => ({
        targetType: t.targetType,
        role: t.role,
      })),
      approvalWorkflowSnapshot: {
        code: docType.code,
        name: docType.name,
      }
    });

    const savedDoc = await this.documentRepository.save(document);
    return this.findOne(savedDoc.id);
  }

  async findAll(userId?: number): Promise<FinanceDocument[]> {
    const where = userId ? [{ userId }, { createdBy: userId }] : {};
    return this.documentRepository.find({ where, order: { createdAt: 'DESC' } });
  }

  async findOne(id: number): Promise<FinanceDocument> {
    const document = await this.documentRepository.findOne({
      where: { id },
      relations: ['type', 'decisions', 'creator', 'user'],
    });
    
    if (!document) {
      throw new NotFoundException(`FinanceDocument with ID ${id} not found`);
    }
    return document;
  }

  async update(id: number, userId: number, updateDto: UpdateFinanceDocumentDto): Promise<FinanceDocument> {
    const document = await this.findOne(id);
    
    if (document.createdBy !== userId) {
      throw new BadRequestException('You can only update your own documents');
    }

    if (document.status !== FinanceDocStatus.DRAFT) {
      throw new BadRequestException('Document cannot be updated in this status');
    }

    Object.assign(document, updateDto);
    await this.documentRepository.save(document);
    return this.findOne(id);
  }

  async processApproval(id: number, approverId: number, dto: ApproveFinanceDocumentDto): Promise<FinanceDocument> {
    const document = await this.findOne(id);
    
    if (document.status !== FinanceDocStatus.SUBMITTED && document.status !== FinanceDocStatus.PARTIALLY_APPROVED) {
      throw new BadRequestException('Document is not pending approval');
    }

    const currentStep = document.approvedCount + 1;

    // Record decision
    await this.decisionRepository.save(
      this.decisionRepository.create({
        documentId: id,
        step: currentStep,
        userId: approverId,
        actorRole: `APPROVER_STEP_${currentStep}`,
        decision: dto.decision,
        comment: dto.comment,
      })
    );

    if (dto.decision === 'REJECT') {
      document.status = FinanceDocStatus.REJECTED;
      document.rejectedAt = new Date();
      document.rejectionReason = dto.comment || 'No reason provided';
    } else {
      document.approvedCount += 1;
      
      if (document.approvedCount >= document.requiredApprovalCountSnapshot) {
        document.status = FinanceDocStatus.APPROVED;
        document.approvedAt = new Date();
      } else {
        document.status = FinanceDocStatus.PARTIALLY_APPROVED;
      }
    }

    await this.documentRepository.save(document);
    return this.findOne(id);
  }
}
