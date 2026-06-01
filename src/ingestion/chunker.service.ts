import { Injectable } from '@nestjs/common';

export interface RawChunk {
  text: string;
  position: number;
}

@Injectable()
export class ChunkerService {
  private readonly chunkSize = 500;
  private readonly overlap = 50;

  chunk(text: string): RawChunk[] {
    if (!text || text.trim().length === 0) return [];

    const words = text.split(/\s+/).filter((w) => w.length > 0);

    if (words.length <= this.chunkSize) {
      return [{ text: words.join(' '), position: 0 }];
    }

    const chunks: RawChunk[] = [];
    let start = 0;
    let position = 0;

    while (start < words.length) {
      const end = Math.min(start + this.chunkSize, words.length);
      chunks.push({ text: words.slice(start, end).join(' '), position });
      position++;
      start += this.chunkSize - this.overlap;
    }

    return chunks;
  }
}
