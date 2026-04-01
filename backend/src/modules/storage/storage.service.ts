import { Injectable } from '@nestjs/common';
import * as Minio from 'minio';

@Injectable()
export class StorageService {
  private minioClient: Minio.Client;
  private bucketName = 'autocartaz';

  constructor() {
    this.minioClient = new Minio.Client({
      endPoint: process.env.MINIO_ENDPOINT || 'localhost',
      port: parseInt(process.env.MINIO_PORT || '9000'),
      useSSL: process.env.NODE_ENV === 'production',
      accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
      secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
    });
    
    this.initBucket();
  }

  private async initBucket() {
    const exists = await this.minioClient.bucketExists(this.bucketName);
    if (!exists) {
      await this.minioClient.makeBucket(this.bucketName, 'us-east-1');
    }
  }

  async uploadFile(buffer: Buffer, filename: string, mimeType: string, companyId: string): Promise<string> {
    await this.minioClient.putObject(this.bucketName, filename, buffer, buffer.length, {
      'Content-Type': mimeType,
      'x-amz-meta-company-id': companyId
    });
    
    // In production, this would be a CDN or public URL if public, 
    // or we return the key to generate signed URLs later.
    return filename; 
  }

  async downloadFile(filename: string): Promise<Buffer> {
    const stream = await this.minioClient.getObject(this.bucketName, filename);
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);
    });
  }

  async getSignedUrl(filename: string): Promise<string> {
    return this.minioClient.presignedGetObject(this.bucketName, filename, 24 * 60 * 60); // 24 hours
  }
}
