import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { ExcelService } from '../modules/excel/excel.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { StorageService } from '../modules/storage/storage.service';

@Processor('excel-processing')
export class ExcelProcessor extends WorkerHost {
  private readonly logger = new Logger(ExcelProcessor.name);

  constructor(
    private excelService: ExcelService,
    private prisma: PrismaService,
    private storage: StorageService
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    const { uploadId, companyId, fileKey } = job.data;
    this.logger.log(`Processing Excel job ${job.id} for upload ${uploadId}`);

    try {
      // Update job status
      await this.prisma.job.update({
        where: { id: job.id },
        data: { status: 'PROCESSING', progress: 10 }
      });

      // Download file from S3/MinIO
      const fileBuffer = await this.storage.downloadFile(fileKey);
      
      await this.prisma.job.update({
        where: { id: job.id },
        data: { progress: 40 }
      });

      // Parse and save
      const result = await this.excelService.parseAndSave(uploadId, fileBuffer, companyId);

      // Update job status
      await this.prisma.job.update({
        where: { id: job.id },
        data: { 
          status: 'COMPLETED', 
          progress: 100,
          result: result as any
        }
      });

      return result;
    } catch (error) {
      this.logger.error(`Failed to process Excel job ${job.id}`, error.stack);
      
      await this.prisma.job.update({
        where: { id: job.id },
        data: { 
          status: 'FAILED',
          result: { error: error.message }
        }
      });
      
      throw error;
    }
  }
}
