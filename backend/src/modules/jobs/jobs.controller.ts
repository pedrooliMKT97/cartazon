import { Controller, Post, Get, Param, Body, UseGuards, Req } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PrismaService } from '../../common/prisma/prisma.service';

@Controller('jobs')
@UseGuards(JwtAuthGuard)
export class JobsController {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('pdf-generation') private pdfQueue: Queue
  ) {}

  @Post('generate-pdf')
  async generatePdf(@Body() body: { uploadId: string, templateId: string }, @Req() req: any) {
    const companyId = req.user.companyId;
    
    // Create Job record
    const jobRecord = await this.prisma.job.create({
      data: {
        type: 'PDF_GENERATION',
        status: 'PENDING',
        uploadId: body.uploadId,
        templateId: body.templateId,
        companyId
      }
    });

    // Add to BullMQ
    await this.pdfQueue.add('generate-pdf', {
      uploadId: body.uploadId,
      templateId: body.templateId,
      companyId,
      jobId: jobRecord.id
    }, { jobId: jobRecord.id });

    return {
      message: 'PDF generation queued',
      jobId: jobRecord.id
    };
  }

  @Get()
  async getJobs(@Req() req: any) {
    return this.prisma.job.findMany({
      where: { companyId: req.user.companyId },
      orderBy: { createdAt: 'desc' },
      take: 50
    });
  }

  @Get(':id')
  async getJobStatus(@Param('id') id: string, @Req() req: any) {
    return this.prisma.job.findFirst({
      where: { id, companyId: req.user.companyId },
      include: {
        generatedFiles: true
      }
    });
  }
}
