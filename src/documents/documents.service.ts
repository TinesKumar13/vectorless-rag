import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Document, DocumentStatus } from '../database/entities/document.entity';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document)
    private readonly documentRepo: Repository<Document>,
    @InjectQueue('ingestion')
    private readonly ingestionQueue: Queue,
  ) {}

  async create(file: Express.Multer.File): Promise<Document> {
    const doc = this.documentRepo.create({
      filename: file.originalname,
      mimeType: file.mimetype,
      filePath: file.path,
      status: DocumentStatus.PENDING,
    });

    const saved = await this.documentRepo.save(doc);
    await this.ingestionQueue.add('ingest', { documentId: saved.id });
    return saved;
  }

  async findAll(): Promise<Document[]> {
    return this.documentRepo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: string): Promise<Document> {
    const doc = await this.documentRepo.findOne({ where: { id } });
    if (!doc) throw new NotFoundException(`Document ${id} not found`);
    return doc;
  }
}
