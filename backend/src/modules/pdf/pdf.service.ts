import { Injectable, Logger } from '@nestjs/common';
import puppeteer from 'puppeteer';
import { PrismaService } from '../../common/prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);

  constructor(
    private prisma: PrismaService,
    private storage: StorageService
  ) {}

  async generateBatchPdf(jobId: string, companyId: string, uploadId: string, templateId: string) {
    this.logger.log(`Generating PDF for job ${jobId}`);
    
    // Fetch valid rows
    const rows = await this.prisma.uploadRow.findMany({
      where: { uploadId, isValid: true }
    });

    // Fetch template
    const template = await this.prisma.template.findUnique({
      where: { id: templateId }
    });

    if (!template) throw new Error('Template not found');

    // Generate HTML content based on template and rows
    const htmlContent = this.buildHtml(rows, template);

    // Launch Puppeteer
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH
    });

    try {
      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
      
      // Generate PDF
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '1cm', right: '1cm', bottom: '1cm', left: '1cm' }
      });

      // Upload to S3/MinIO
      const filename = `cartazes-${jobId}.pdf`;
      const url = await this.storage.uploadFile(pdfBuffer, filename, 'application/pdf', companyId);

      // Save record in DB
      await this.prisma.generatedFile.create({
        data: {
          jobId,
          companyId,
          filename,
          url,
          size: pdfBuffer.length,
          mimeType: 'application/pdf'
        }
      });

      return url;
    } finally {
      await browser.close();
    }
  }

  private buildHtml(rows: any[], template: any): string {
    // In a real app, this would use a templating engine like Handlebars or EJS
    // and respect the layoutGrid (e.g., 1x1, 2x2)
    
    let itemsHtml = rows.map(row => `
      <div class="card" style="border: 2px solid ${template.colors?.primary || '#000'}; padding: 20px; margin-bottom: 20px; page-break-inside: avoid;">
        ${template.bannerImageUrl ? `<img src="${template.bannerImageUrl}" style="width: 100%; height: 100px; object-fit: cover;" />` : ''}
        <h1 style="font-family: ${template.fontStyles?.family || 'sans-serif'}; color: ${template.colors?.text || '#333'}">${row.productName}</h1>
        ${row.oldPrice ? `<p style="text-decoration: line-through; color: #888;">De: R$ ${row.oldPrice}</p>` : ''}
        <h2 style="color: ${template.colors?.secondary || '#e53e3e'}; font-size: ${template.fontStyles?.size || '48px'}">Por: R$ ${row.newPrice}</h2>
        ${row.limit ? `<p>Limite: ${row.limit}</p>` : ''}
        ${row.validUntil ? `<p>Válido até: ${row.validUntil.toLocaleDateString()}</p>` : ''}
      </div>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: sans-serif; }
          .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }
        </style>
      </head>
      <body>
        <div class="grid">
          ${itemsHtml}
        </div>
      </body>
      </html>
    `;
  }
}
