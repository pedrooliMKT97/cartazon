import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { UploadsController } from './modules/uploads/uploads.controller';
import { JobsController } from './modules/jobs/jobs.controller';
import { ExcelService } from './modules/excel/excel.service';
import { PdfService } from './modules/pdf/pdf.service';
import { StorageService } from './modules/storage/storage.service';
import { PrismaService } from './common/prisma/prisma.service';
import { ExcelProcessor } from './workers/excel.processor';
import { PdfProcessor } from './workers/pdf.processor';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
    }),
    BullModule.registerQueue({
      name: 'excel-processing',
    }),
    BullModule.registerQueue({
      name: 'pdf-generation',
    }),
  ],
  controllers: [UploadsController, JobsController],
  providers: [
    PrismaService,
    StorageService,
    ExcelService,
    PdfService,
    ExcelProcessor,
    PdfProcessor
  ],
})
export class AppModule {}
