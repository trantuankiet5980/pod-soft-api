import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LeaveType } from './entities/leave-type.entity';
import { LeavePolicy } from './entities/leave-policy.entity';
import { CreateLeaveTypeDto, UpdateLeaveTypeDto } from './dto/leave-type.dto';

@Injectable()
export class LeaveTypesService {
  constructor(
    @InjectRepository(LeaveType)
    private leaveTypeRepository: Repository<LeaveType>,
    @InjectRepository(LeavePolicy)
    private leavePolicyRepository: Repository<LeavePolicy>,
  ) {}

  async create(createDto: CreateLeaveTypeDto): Promise<LeaveType> {
    const existing = await this.leaveTypeRepository.findOne({ where: { code: createDto.code } });
    if (existing) {
      throw new BadRequestException('Leave type code already exists');
    }

    const leaveType = this.leaveTypeRepository.create({
      name: createDto.name,
      code: createDto.code,
      approvalCatalogCode: createDto.approvalCatalogCode,
      defaultDays: createDto.defaultDays,
      isPaid: createDto.isPaid,
    });

    const savedLeaveType = await this.leaveTypeRepository.save(leaveType);

    const policy = this.leavePolicyRepository.create({
      leaveTypeId: savedLeaveType.id,
      resetType: createDto.resetType || 'ANNUAL',
      resetMonth: createDto.resetMonth || 1,
      allowRollover: createDto.allowRollover || false,
      maxRolloverDays: createDto.maxRolloverDays || 0,
    });
    
    await this.leavePolicyRepository.save(policy);

    return this.findOne(savedLeaveType.id);
  }

  async findAll(): Promise<LeaveType[]> {
    return this.leaveTypeRepository.find({ relations: ['policy', 'approvalConfig'] });
  }

  async findOne(id: number): Promise<LeaveType> {
    const leaveType = await this.leaveTypeRepository.findOne({
      where: { id },
      relations: ['policy', 'approvalConfig'],
    });
    
    if (!leaveType) {
      throw new NotFoundException(`LeaveType with ID ${id} not found`);
    }
    return leaveType;
  }

  async update(id: number, updateDto: UpdateLeaveTypeDto): Promise<LeaveType> {
    const leaveType = await this.findOne(id);
    
    if (updateDto.name !== undefined) leaveType.name = updateDto.name;
    if (updateDto.approvalCatalogCode !== undefined) leaveType.approvalCatalogCode = updateDto.approvalCatalogCode;
    if (updateDto.defaultDays !== undefined) leaveType.defaultDays = updateDto.defaultDays;
    if (updateDto.isPaid !== undefined) leaveType.isPaid = updateDto.isPaid;
    if (updateDto.isActive !== undefined) leaveType.isActive = updateDto.isActive;

    await this.leaveTypeRepository.save(leaveType);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const leaveType = await this.findOne(id);
    await this.leaveTypeRepository.remove(leaveType);
  }
}
