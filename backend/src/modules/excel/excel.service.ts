import { Injectable, Logger } from '@nestjs/common';
import * as xlsx from 'xlsx';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class ExcelService {
  private readonly logger = new Logger(ExcelService.name);

  constructor(private prisma: PrismaService) {}

  async parseAndSave(uploadId: string, fileBuffer: Buffer, companyId: string) {
    this.logger.log(`Parsing Excel file for upload ${uploadId}`);
    
    try {
      const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert to JSON
      const rawData = xlsx.utils.sheet_to_json(worksheet);
      
      const rowsToInsert = [];
      let validCount = 0;
      let errorCount = 0;

      for (const row of rawData as any[]) {
        // Column auto-detection mapping (simplified)
        const mappedRow = this.mapColumns(row);
        const validation = this.validateRow(mappedRow);

        rowsToInsert.push({
          uploadId,
          productName: mappedRow.productName,
          oldPrice: mappedRow.oldPrice,
          newPrice: mappedRow.newPrice,
          limit: mappedRow.limit,
          validUntil: mappedRow.validUntil ? new Date(mappedRow.validUntil) : null,
          barcode: mappedRow.barcode,
          rawData: row,
          isValid: validation.isValid,
          errors: validation.errors.length > 0 ? validation.errors : null,
        });

        if (validation.isValid) validCount++;
        else errorCount++;
      }

      // Batch insert
      await this.prisma.uploadRow.createMany({
        data: rowsToInsert,
      });

      this.logger.log(`Parsed ${rawData.length} rows. Valid: ${validCount}, Errors: ${errorCount}`);
      
      return {
        total: rawData.length,
        valid: validCount,
        errors: errorCount
      };
    } catch (error) {
      this.logger.error(`Error parsing Excel: ${error.message}`, error.stack);
      throw error;
    }
  }

  private mapColumns(row: any) {
    // Basic auto-detection logic
    const getVal = (keys: string[]) => {
      const key = Object.keys(row).find(k => keys.some(match => k.toLowerCase().includes(match)));
      return key ? row[key] : null;
    };

    return {
      productName: getVal(['produto', 'nome', 'descricao', 'product', 'name']),
      oldPrice: this.parsePrice(getVal(['preco antigo', 'de', 'old price'])),
      newPrice: this.parsePrice(getVal(['preco novo', 'por', 'preco', 'new price', 'price'])),
      limit: getVal(['limite', 'maximo', 'limit']),
      validUntil: getVal(['validade', 'ate', 'valid until']),
      barcode: getVal(['codigo', 'ean', 'barcode']),
    };
  }

  private parsePrice(val: any): number | null {
    if (!val) return null;
    if (typeof val === 'number') return val;
    const parsed = parseFloat(val.toString().replace(',', '.').replace(/[^0-9.]/g, ''));
    return isNaN(parsed) ? null : parsed;
  }

  private validateRow(mappedRow: any) {
    const errors = [];
    if (!mappedRow.productName) errors.push('Product name is required');
    if (!mappedRow.newPrice) errors.push('New price is required');
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}
