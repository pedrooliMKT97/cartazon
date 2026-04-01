import { Controller, Post, Get, Param, UseInterceptors, UploadedFile, UseGuards, Req } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PrismaService } from '../../common/prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

@Controller('uploads')
@UseGuards(JwtAuthGuard)
export class UploadsController {
  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
    @InjectQueue('excel-processing') private excelQueue: Queue
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: Express.Multer.File, @Req() req: any) {
    const companyId = req.user.companyId;
    
    // 1. Upload to S3/MinIO
    const fileKey = `uploads/${companyId}/${Date.now()}-${file.originalname}`;
    const url = await this.storage.uploadFile(file.buffer, fileKey, file.mimetype, companyId);

    // 2. Create Upload record
    const upload = await this.prisma.upload.create({
      data: {
        filename: fileKey,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        url,
        companyId
      }
    });

    // 3. Create Job record
    const jobRecord = await this.prisma.job.create({
      data: {
        type: 'EXCEL_PROCESSING',
        status: 'PENDING',
        uploadId: upload.id,
        companyId
      }
    });

    // 4. Add to BullMQ
    await this.excelQueue.add('process-excel', {
      uploadId: upload.id,
      companyId,
      fileKey,
      jobId: jobRecord.id
    }, { jobId: jobRecord.id });

    return {
      message: 'File uploaded successfully and queued for processing',
      uploadId: upload.id,
      jobId: jobRecord.id
    };
  }

  @Get()
  async getUploads(@Req() req: any) {
    return this.prisma.upload.findMany({
      where: { companyId: req.user.companyId },
      orderBy: { createdAt: 'desc' }
    });
  }

  @Get(':id')
  async getUploadDetails(@Param('id') id: string, @Req() req: any) {
    return this.prisma.upload.findFirst({
      where: { id, companyId: req.user.companyId },
      include: {
        jobs: true,
        _count: {
          select: { rows: true }
        }
      }
    });
  }
}
