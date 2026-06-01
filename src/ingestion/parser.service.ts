import { Injectable } from '@nestjs/common';
import * as fs from 'fs/promises';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require('pdf-parse') as (
  buf: Buffer,
) => Promise<{ text: string }>;
import * as mammoth from 'mammoth';

export interface ParsedDocument {
  text: string;
  mimeType: string;
}

@Injectable()
export class ParserService {
  async parse(filePath: string, mimeType: string): Promise<ParsedDocument> {
    if (mimeType === 'application/pdf') {
      return this.parsePdf(filePath);
    }
    if (
      mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      return this.parseDocx(filePath);
    }
    throw new Error(`Unsupported mime type: ${mimeType}`);
  }

  private async parsePdf(filePath: string): Promise<ParsedDocument> {
    const buffer = await fs.readFile(filePath);
    const result = await pdfParse(buffer);
    return { text: result.text, mimeType: 'application/pdf' };
  }

  private async parseDocx(filePath: string): Promise<ParsedDocument> {
    const result = await mammoth.extractRawText({ path: filePath });
    return {
      text: result.value,
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };
  }
}
