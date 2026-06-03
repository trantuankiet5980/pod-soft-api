import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FinanceDocumentType } from './entities/finance-document-type.entity';
import { FinanceDocumentApprovalTarget } from './entities/finance-document-approval-target.entity';
import { CreateFinanceDocumentTypeDto, UpdateFinanceDocumentTypeDto } from './dto/finance-document-type.dto';

@Injectable()
export class FinanceDocumentTypesService {
  constructor(
    @InjectRepository(FinanceDocumentType)
    private documentTypeRepository: Repository<FinanceDocumentType>,
    @InjectRepository(FinanceDocumentApprovalTarget)
    private targetRepository: Repository<FinanceDocumentApprovalTarget>,
  ) {}

  async create(createDto: CreateFinanceDocumentTypeDto): Promise<FinanceDocumentType> {
    const existing = await this.documentTypeRepository.findOne({ where: { code: createDto.code } });
    if (existing) {
      throw new BadRequestException('Finance Document Type code already exists');
    }

    const type = this.documentTypeRepository.create(createDto);
    return this.documentTypeRepository.save(type);
  }

  async findAll(): Promise<FinanceDocumentType[]> {
    return this.documentTypeRepository.find({ relations: ['approvalTargets'] });
  }

  async findOne(id: number): Promise<FinanceDocumentType> {
    const type = await this.documentTypeRepository.findOne({
      where: { id },
      relations: ['approvalTargets'],
    });
    
    if (!type) {
      throw new NotFoundException(`FinanceDocumentType with ID ${id} not found`);
    }
    return type;
  }

  async update(id: number, updateDto: UpdateFinanceDocumentTypeDto): Promise<FinanceDocumentType> {
    const type = await this.findOne(id);
    Object.assign(type, updateDto);
    await this.documentTypeRepository.save(type);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const type = await this.findOne(id);
    await this.documentTypeRepository.remove(type);
  }
}
