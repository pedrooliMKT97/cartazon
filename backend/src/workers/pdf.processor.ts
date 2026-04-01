import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PdfService } from '../modules/pdf/pdf.service';
import { PrismaService } from '../common/prisma/prisma.service';

@Processor('pdf-generation')
export class PdfProcessor extends WorkerHost {
  private readonly logger = new Logger(PdfProcessor.name);

  constructor(
    private pdfService: PdfService,
    private prisma: PrismaService
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    const { uploadId, templateId, companyId, jobId } = job.data;
    this.logger.log(`Processing PDF generation job ${job.id} for upload ${uploadId}`);

    try {
      await this.prisma.job.update({
        where: { id: jobId },
        data: { status: 'PROCESSING', progress: 10 }
      });

      // Generate PDF
      const pdfUrl = await this.pdfService.generateBatchPdf(jobId, companyId, uploadId, templateId);

      await this.prisma.job.update({
        where: { id: jobId },
        data: { 
          status: 'COMPLETED', 
          progress: 100,
          result: { url: pdfUrl }
        }
      });

      return { url: pdfUrl };
    } catch (error) {
      this.logger.error(`Failed to process PDF job ${job.id}`, error.stack);
      
      await this.prisma.job.update({
        where: { id: jobId },
        data: { 
          status: 'FAILED',
          result: { error: error.message }
        }
      });
      
      throw error;
    }
  }
}
