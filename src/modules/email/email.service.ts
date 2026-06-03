import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;
  private readonly isConfigured: boolean;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    const port = this.configService.get<number>('SMTP_PORT');
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASSWORD');

    if (host && port && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465, // true for 465, false for other ports
        auth: {
          user,
          pass,
        },
      });
      this.isConfigured = true;
    } else {
      this.logger.warn('SMTP settings are incomplete. Email sending will be disabled.');
      this.isConfigured = false;
    }
  }

  private baseTemplate(title: string, bodyHtml: string): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px; }
          .header { background-color: #2196F3; color: white; padding: 15px; border-radius: 5px 5px 0 0; text-align: center; }
          .content { padding: 20px; }
          .footer { margin-top: 20px; font-size: 12px; color: #777; text-align: center; border-top: 1px solid #eee; padding-top: 10px; }
          .btn { display: inline-block; padding: 10px 20px; background-color: #2196F3; color: white; text-decoration: none; border-radius: 3px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h2>${title}</h2>
          </div>
          <div class="content">
            ${bodyHtml}
          </div>
          <div class="footer">
            <p>Email này được gửi tự động từ hệ thống POD CRM.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  async sendMail(options: SendMailOptions): Promise<boolean> {
    if (!this.isConfigured || !this.transporter) {
      this.logger.warn(`Skip sending email to ${options.to} because SMTP is not configured.`);
      return false;
    }

    try {
      const from = this.configService.get<string>('SMTP_FROM') || 'noreply@pod-crm.com';
      await this.transporter.sendMail({
        from: `POD CRM <${from}>`,
        to: options.to,
        subject: options.subject,
        html: this.baseTemplate(options.subject, options.html),
      });
      this.logger.log(`Email sent successfully to ${options.to}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send email to ${options.to}`, error);
      return false;
    }
  }

  // --- Specific Notification Methods ---

  async sendReportPendingApproval(toEmail: string, employeeName: string, reportType: string, reportId: number) {
    const html = `
      <p>Xin chào,</p>
      <p>Bạn có một đơn <strong>${reportType} (#${reportId})</strong> mới từ nhân viên <strong>${employeeName}</strong> đang chờ duyệt.</p>
      <p>Vui lòng đăng nhập vào hệ thống để kiểm tra và xử lý.</p>
    `;
    await this.sendMail({
      to: toEmail,
      subject: 'Thông báo: Có đơn từ mới cần duyệt',
      html,
    });
  }

  async sendReportApproved(toEmail: string, reportType: string, reportId: number) {
    const html = `
      <p>Xin chào,</p>
      <p>Đơn <strong>${reportType} (#${reportId})</strong> của bạn đã được <strong>PHÊ DUYỆT</strong>.</p>
    `;
    await this.sendMail({
      to: toEmail,
      subject: 'Thông báo: Đơn từ của bạn đã được duyệt',
      html,
    });
  }

  async sendReportReturned(toEmail: string, reportType: string, reason: string) {
    const html = `
      <p>Xin chào,</p>
      <p>Đơn <strong>${reportType}</strong> của bạn đã bị <strong>TRẢ LẠI/TỪ CHỐI</strong>.</p>
      <p><strong>Lý do:</strong> ${reason}</p>
    `;
    await this.sendMail({
      to: toEmail,
      subject: 'Thông báo: Đơn từ của bạn bị trả lại',
      html,
    });
  }
}
