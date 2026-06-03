import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import PDFDocument from 'pdfkit';

@Injectable()
export class DocumentService {
  private readonly logger = new Logger(DocumentService.name);
  private readonly templatesDir = path.join(process.cwd(), 'public', 'templates');
  private readonly outputDir = path.join(process.cwd(), 'public', 'generated');

  constructor() {
    // Ensure output directory exists
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  async generateContractDocument(
    templateName: string,
    data: any, // Contract entity
    outputFileName: string,
  ): Promise<string> {
    const outputPath = path.join(this.outputDir, outputFileName);

    return new Promise((resolve, reject) => {
      try {
        this.logger.log(`Generating PDF document ${outputFileName}`);
        
        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const stream = fs.createWriteStream(outputPath);
        
        doc.pipe(stream);
        
        // Register fonts for Vietnamese support
        const fontRegularPath = path.join(process.cwd(), 'public', 'fonts', 'Roboto-Regular.ttf');
        const fontBoldPath = path.join(process.cwd(), 'public', 'fonts', 'Roboto-Bold.ttf');
        
        if (fs.existsSync(fontRegularPath) && fs.existsSync(fontBoldPath)) {
          doc.registerFont('Roboto', fontRegularPath);
          doc.registerFont('Roboto-Bold', fontBoldPath);
        }

        const fontRegular = fs.existsSync(fontRegularPath) ? 'Roboto' : 'Helvetica';
        const fontBold = fs.existsSync(fontBoldPath) ? 'Roboto-Bold' : 'Helvetica-Bold';

        const employeeName = data?.employee?.fullName || 'Unknown Employee';
        const type = data?.type || 'CONTRACT';
        const status = data?.status || 'UNKNOWN';
        const formatCurrency = (val: number | null | undefined) => {
          if (val === null || val === undefined) return '0 VND';
          return new Intl.NumberFormat('en-US').format(val) + ' VND';
        };

        const baseSalary = formatCurrency(data?.baseSalary);
        
        const allowances = [];
        if (data?.mealAllowance) allowances.push(`Meal Allowance: ${formatCurrency(data.mealAllowance)}`);
        if (data?.housingAllowance) allowances.push(`Housing Allowance: ${formatCurrency(data.housingAllowance)}`);
        if (data?.phoneAllowance) allowances.push(`Phone Allowance: ${formatCurrency(data.phoneAllowance)}`);
        if (data?.fuelAllowance) allowances.push(`Fuel Allowance: ${formatCurrency(data.fuelAllowance)}`);
        
        // Draw Header Banner
        doc.rect(0, 0, doc.page.width, 120).fill('#0f172a');
        doc.font(fontBold).fontSize(28).fillColor('#ffffff').text('EMPLOYMENT CONTRACT', 0, 40, { align: 'center', width: doc.page.width, characterSpacing: 2 });
        doc.font(fontRegular).fontSize(12).fillColor('#94a3b8').text('SUMMARY OF TERMS & CONDITIONS', 0, 75, { align: 'center', width: doc.page.width, characterSpacing: 1 });

        // Content starting below the banner
        doc.y = 150;
        const startX = 50;
        const contentWidth = doc.page.width - 100;

        const drawSection = (title: string, yOffset: number) => {
          doc.y = yOffset;
          doc.rect(startX, doc.y, contentWidth, 30).fill('#f8fafc');
          doc.font(fontBold).fontSize(14).fillColor('#1e293b').text(title, startX + 15, doc.y + 8);
          doc.y += 15;
          doc.moveTo(startX, doc.y).lineTo(startX + contentWidth, doc.y).lineWidth(1).strokeColor('#e2e8f0').stroke();
          doc.y += 15;
        };

        const drawRow = (label: string, value: string) => {
          doc.font(fontRegular).fontSize(11).fillColor('#64748b').text(label, startX + 15, doc.y, { continued: false });
          doc.font(fontBold).fontSize(11).fillColor('#0f172a').text(value, startX + 150, doc.y - 13);
          doc.y += 10;
        };

        // Section 1: Employee Info
        drawSection('1. EMPLOYEE DETAILS', doc.y);
        drawRow('Full Name:', employeeName);
        drawRow('Employee ID:', data?.employee?.employeeCode || 'N/A');

        // Section 2: Contract Info
        drawSection('2. CONTRACT INFORMATION', doc.y + 10);
        drawRow('Contract Type:', type.replace(/_/g, ' '));
        drawRow('Current Status:', status);
        drawRow('Reference No:', data?.contractNo || data?.probationNo || 'N/A');
        
        const formatDate = (dateString?: string | Date) => dateString ? new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : null;
        
        const probFrom = formatDate(data?.probationFrom);
        const probTo = formatDate(data?.probationTo);
        if (probFrom || probTo) {
          drawRow('Probation Period:', `${probFrom || 'N/A'} - ${probTo || 'N/A'}`);
        }
        
        drawRow('Official Period:', `${formatDate(data?.officialFrom) || 'N/A'} - ${data?.officialTo ? formatDate(data?.officialTo) : 'Indefinite'}`);

        // Section 3: Compensation
        drawSection('3. COMPENSATION & BENEFITS', doc.y + 10);
        drawRow('Base Salary:', baseSalary);
        
        doc.font(fontRegular).fontSize(11).fillColor('#64748b').text('Allowances:', startX + 15, doc.y);
        if (allowances.length > 0) {
          doc.font(fontBold).fontSize(11).fillColor('#0f172a');
          allowances.forEach((a, i) => {
            doc.text(`• ${a}`, startX + 150, i === 0 ? doc.y - 13 : doc.y);
          });
          doc.y += 10;
        } else {
          doc.font(fontBold).fontSize(11).fillColor('#0f172a').text('None', startX + 150, doc.y - 13);
          doc.y += 10;
        }

        // Section 4: Notes
        drawSection('4. ADDITIONAL NOTES', doc.y + 10);
        doc.font(fontRegular).fontSize(11).fillColor('#334155').text(data?.notes || 'No additional notes provided.', startX + 15, doc.y, { width: contentWidth - 30, lineGap: 4 });

        // Ensure footer stays on the bottom of the first page (or current page) without breaking
        doc.page.margins.bottom = 0;
        
        const bottomY = doc.page.height - 50;
        
        doc.moveTo(startX, bottomY - 15).lineTo(startX + contentWidth, bottomY - 15).lineWidth(1).strokeColor('#e2e8f0').stroke();
        doc.font(fontRegular).fontSize(9).fillColor('#94a3b8').text('This document is automatically generated by OPS Manager.', startX, bottomY, { align: 'center', width: contentWidth });
        doc.text(`Generated on: ${new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}`, startX, bottomY + 12, { align: 'center', width: contentWidth });

        doc.end();

        stream.on('finish', () => resolve(outputPath));
        stream.on('error', (err) => reject(err));
      } catch (error: any) {
        this.logger.error(`Error generating document: ${error.message}`);
        reject(error);
      }
    });
  }
}
