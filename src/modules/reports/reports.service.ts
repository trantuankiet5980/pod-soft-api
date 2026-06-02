import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Report } from './entities/report.entity';
import { ReportActivity } from './entities/report-activity.entity';
import { ReportApprovalDecision } from './entities/report-approval-decision.entity';
import { CreateReportDto, UpdateReportDto, ApproveReportDto } from './dto/report.dto';
import { ReportStatus } from './enums/report-status.enum';
import { EmailService } from '../email/email.service';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report)
    private reportRepository: Repository<Report>,
    @InjectRepository(ReportActivity)
    private activityRepository: Repository<ReportActivity>,
    @InjectRepository(ReportApprovalDecision)
    private decisionRepository: Repository<ReportApprovalDecision>,
    private emailService: EmailService,
  ) {}

  async create(userId: number, createDto: CreateReportDto): Promise<Report> {
    const status = createDto.status || ReportStatus.SUBMITTED;
    const report = this.reportRepository.create({
      userId,
      ...createDto,
      status,
      submittedAt: status === ReportStatus.DRAFT ? null : new Date(),
    });

    const savedReport = await this.reportRepository.save(report);

    // Create activity log
    await this.activityRepository.save(
      this.activityRepository.create({
        reportId: savedReport.id,
        actorId: userId,
        actorRole: 'EMPLOYEE',
        action: 'SUBMIT',
      })
    );

    return this.findOne(savedReport.id);
  }

  async findAll(userId?: number): Promise<Report[]> {
    const where = userId ? { userId } : {};
    return this.reportRepository.find({ where, order: { createdAt: 'DESC' } });
  }

  async findOne(id: number): Promise<Report> {
    const report = await this.reportRepository.findOne({
      where: { id },
      relations: ['activities', 'approvalDecisions', 'user'],
    });
    
    if (!report) {
      throw new NotFoundException(`Report with ID ${id} not found`);
    }
    return report;
  }

  async update(id: number, userId: number, updateDto: UpdateReportDto): Promise<Report> {
    const report = await this.findOne(id);
    
    if (report.userId !== userId) {
      throw new BadRequestException('You can only update your own reports');
    }

    if (report.status !== ReportStatus.DRAFT && report.status !== ReportStatus.RETURNED_L1) {
      throw new BadRequestException('Report cannot be updated in this status');
    }

    if (updateDto.status === ReportStatus.SUBMITTED && report.status === ReportStatus.DRAFT) {
      report.submittedAt = new Date();
      // Record activity
      await this.activityRepository.save(
        this.activityRepository.create({
          reportId: report.id,
          actorId: userId,
          actorRole: 'EMPLOYEE',
          action: 'SUBMIT',
        })
      );
    }

    Object.assign(report, updateDto);
    await this.reportRepository.save(report);
    return this.findOne(id);
  }

  async processApproval(id: number, approverId: number, dto: ApproveReportDto, level: number): Promise<Report> {
    const report = await this.findOne(id);
    
    const newStatus = dto.decision === 'APPROVE' 
      ? (level === 1 ? ReportStatus.APPROVED_L1 : ReportStatus.APPROVED_FINAL)
      : (level === 1 ? ReportStatus.RETURNED_L1 : ReportStatus.RETURNED_L2);

    report.status = newStatus;
    
    if (level === 1) {
      report.l1ApproverId = approverId;
      report.l1ApprovedAt = new Date();
    } else {
      report.l2ApproverId = approverId;
      report.l2ApprovedAt = new Date();
    }

    if (dto.decision === 'REJECT') {
      report.returnReason = dto.comment || 'No reason provided';
    } else if (newStatus === ReportStatus.APPROVED_FINAL) {
      report.closedAt = new Date();
    }

    await this.reportRepository.save(report);

    // Record decision
    await this.decisionRepository.save(
      this.decisionRepository.create({
        reportId: id,
        step: level,
        userId: approverId,
        actorRole: `APPROVER_L${level}`,
        decision: dto.decision,
        comment: dto.comment,
      })
    );

    // Record activity
    await this.activityRepository.save(
      this.activityRepository.create({
        reportId: id,
        actorId: approverId,
        actorRole: `APPROVER_L${level}`,
        action: dto.decision,
        comment: dto.comment,
      })
    );

    // Send email logic (mock)
    if (dto.decision === 'APPROVE' && report.user?.email) {
      await this.emailService.sendReportApproved(report.user.email, report.type, report.id);
    } else if (dto.decision === 'REJECT' && report.user?.email) {
      await this.emailService.sendReportReturned(report.user.email, report.type, report.returnReason || '');
    }

    return this.findOne(id);
  }
}
