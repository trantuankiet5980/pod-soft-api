import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Contract, ContractStatus } from '../entities/contract.entity';

@Injectable()
export class ContractExpiryCron {
  private readonly logger = new Logger(ContractExpiryCron.name);

  constructor(
    @InjectRepository(Contract)
    private readonly contractRepository: Repository<Contract>,
  ) {}

  // Run every day at midnight
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleContractExpiry() {
    this.logger.log('Running daily contract expiry check...');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find and expire contracts whose officialTo < today
    const expiredContracts = await this.contractRepository.find({
      where: {
        status: ContractStatus.ACTIVE,
        officialTo: LessThan(today),
        isDeleted: false,
      },
    });

    for (const contract of expiredContracts) {
      contract.status = ContractStatus.EXPIRED;
      await this.contractRepository.save(contract);
      this.logger.log(`Contract ${contract.contractNo || contract.id} expired automatically.`);
      
      // TODO: Integration with NotificationModule to send email/in-app alert
    }

    // TODO: Send alerts for contracts expiring in 30, 15, 7 days.
    // e.g. officialTo between today+7 and today+8
  }
}
