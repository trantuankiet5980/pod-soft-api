import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Contract, ContractStatus } from './entities/contract.entity';
import { CreateContractDto } from './dto/create-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';
import { EmployeeChangeHistory } from '../audit/entities/employee-change-history.entity';
import { AuditLog, AuditAction } from '../audit/entities/audit-log.entity';
import { Employee } from '../employees/entities/employee.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class ContractsService {
  private readonly logger = new Logger(ContractsService.name);

  constructor(
    @InjectRepository(Contract)
    private readonly contractRepository: Repository<Contract>,
    private readonly dataSource: DataSource,
  ) {}

  async findAllByEmployee(identifier: string, limit: number = 10, offset: number = 0): Promise<[Contract[], number]> {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);
    let employeeId = identifier;

    if (!isUuid) {
      // Find employee by user_id if identifier is not a UUID
      const employee = await this.dataSource.getRepository(Employee).findOne({
        where: { userId: parseInt(identifier, 10) }
      });
      if (!employee) return [[], 0]; // Return empty if no employee profile exists
      employeeId = employee.id;
    }

    return this.contractRepository.findAndCount({
      where: { employeeId, isDeleted: false },
      order: { createdAt: 'DESC' },
      relations: ['annexes'],
      take: limit,
      skip: offset,
    });
  }

  async findById(id: string): Promise<Contract> {
    const contract = await this.contractRepository.findOne({
      where: { id, isDeleted: false },
      relations: ['employee'],
    });
    if (!contract) {
      throw new NotFoundException('Contract not found');
    }
    return contract;
  }

  async create(createContractDto: CreateContractDto, userId?: number): Promise<Contract> {
    let employeeId = createContractDto.employeeId || '';
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(employeeId);

    let employee: Employee | null = null;

    if (!isUuid) {
      employee = await this.dataSource.getRepository(Employee).findOne({
        where: { userId: parseInt(employeeId, 10) }
      });
      if (!employee) {
        // Auto-create Employee profile
        const user = await this.dataSource.getRepository(User).findOne({ where: { id: parseInt(employeeId, 10) } });
        if (!user) {
          throw new BadRequestException('User does not exist.');
        }
        employee = this.dataSource.getRepository(Employee).create({
          userId: user.id,
          employeeCode: `EMP-${user.id}-${Date.now().toString().slice(-4)}`,
          fullName: user.fullName || user.username || 'Unknown Employee',
        });
        await this.dataSource.getRepository(Employee).save(employee);
      }
      employeeId = employee.id;
      createContractDto.employeeId = employee.id;
    } else {
      employee = await this.dataSource.getRepository(Employee).findOneBy({ id: employeeId });
      if (!employee) {
        throw new BadRequestException('Employee does not exist.');
      }
    }

    let contractNo = createContractDto.contractNo;
    if (!contractNo || contractNo.trim() === '') {
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      
      let prefix = 'CON';
      if (createContractDto.type) {
        // e.g., DEFINITE_TERM -> DEF
        prefix = createContractDto.type.substring(0, 3).toUpperCase();
      }
      const employeeCode = employee.employeeCode || 'UNKNOWN';
      contractNo = `${prefix}-${dateStr}-${employeeCode}`;
    }

    const contract = this.contractRepository.create({
      ...createContractDto,
      contractNo,
      status: ContractStatus.DRAFT,
    });

    const saved = await this.contractRepository.save(contract);
    
    // Log audit
    if (userId) {
      await this.logAudit(userId, saved.employeeId, AuditAction.CREATE, 'Contract', saved.id, null, saved);
    }

    return saved;
  }

  async update(id: string, updateDto: UpdateContractDto, userId?: number): Promise<Contract> {
    const contract = await this.contractRepository.findOneBy({ id, isDeleted: false });
    if (!contract) throw new NotFoundException('Contract not found');

    const oldData = { ...contract };
    Object.assign(contract, updateDto);
    
    const saved = await this.contractRepository.save(contract);

    if (userId) {
      await this.logAudit(userId, contract.employeeId, AuditAction.UPDATE, 'Contract', id, oldData, saved);
    }
    return saved;
  }

  async activate(id: string, userId: number): Promise<Contract> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const contract = await queryRunner.manager.findOne(Contract, { where: { id, isDeleted: false } });
      if (!contract) throw new NotFoundException('Contract not found');
      if (contract.status !== ContractStatus.DRAFT) throw new BadRequestException('Only DRAFT contracts can be activated');

      // 1. Expire all currently ACTIVE contracts for this employee
      await queryRunner.manager.update(
        Contract,
        { employeeId: contract.employeeId, status: ContractStatus.ACTIVE, isDeleted: false },
        { status: ContractStatus.EXPIRED, updatedAt: new Date() }
      );

      // 2. Activate this contract
      contract.status = ContractStatus.ACTIVE;
      const saved = await queryRunner.manager.save(contract);

      // 3. Log History
      const history = queryRunner.manager.create(EmployeeChangeHistory, {
        employeeId: contract.employeeId,
        changedBy: userId,
        fieldName: 'ContractStatus',
        oldValue: ContractStatus.DRAFT,
        newValue: ContractStatus.ACTIVE,
        reason: 'Activated new contract',
      });
      await queryRunner.manager.save(history);

      await queryRunner.commitTransaction();
      return saved;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async terminate(id: string, userId: number): Promise<Contract> {
    try {
      const contract = await this.contractRepository.findOneBy({ id, isDeleted: false });
      if (!contract) throw new NotFoundException('Contract not found');
      if (contract.status === ContractStatus.EXPIRED || contract.status === ContractStatus.TERMINATED) {
        throw new BadRequestException('Contract already expired or terminated');
      }

      contract.status = ContractStatus.TERMINATED;
      const saved = await this.contractRepository.save(contract);

      await this.logAudit(userId, contract.employeeId, AuditAction.TERMINATE, 'Contract', id, null, saved);
      return saved;
    } catch (err: any) {
      this.logger.error('TERMINATE ERROR:', err);
      throw new BadRequestException('Terminate failed: ' + err.message);
    }
  }

  private async logAudit(userId: number, employeeId: string, action: AuditAction, entity: string, entityId: string, oldData: any, newData: any) {
    await this.dataSource.getRepository(AuditLog).save({
      userId,
      employeeId,
      action,
      entity,
      entityId,
      oldData,
      newData,
    });
  }
}
