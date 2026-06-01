import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Document } from '../database/entities/document.entity';
import { DocNode } from '../database/entities/doc-node.entity';
import { DocChunk } from '../database/entities/doc-chunk.entity';
import { IngestionProcessor } from './ingestion.processor';
import { ParserService } from './parser.service';
import { StructureService } from './structure.service';
import { ChunkerService } from './chunker.service';
import { SummarizerService } from './summarizer.service';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'ingestion' }),
    TypeOrmModule.forFeature([Document, DocNode, DocChunk]),
  ],
  providers: [
    IngestionProcessor,
    ParserService,
    StructureService,
    ChunkerService,
    SummarizerService,
  ],
})
export class IngestionModule {}
