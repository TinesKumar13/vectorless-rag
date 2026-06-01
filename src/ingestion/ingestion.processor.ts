import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document, DocumentStatus } from '../database/entities/document.entity';
import { DocNode } from '../database/entities/doc-node.entity';
import { DocChunk } from '../database/entities/doc-chunk.entity';
import { ParserService } from './parser.service';
import { StructureService, RawNode } from './structure.service';
import { ChunkerService } from './chunker.service';
import { SummarizerService } from './summarizer.service';

@Processor('ingestion')
export class IngestionProcessor extends WorkerHost {
  constructor(
    @InjectRepository(Document) private readonly docs: Repository<Document>,
    @InjectRepository(DocNode) private readonly nodes: Repository<DocNode>,
    @InjectRepository(DocChunk) private readonly chunks: Repository<DocChunk>,
    private readonly parser: ParserService,
    private readonly structure: StructureService,
    private readonly chunker: ChunkerService,
    private readonly summarizer: SummarizerService,
  ) {
    super();
  }

  async process(job: Job<{ documentId: string }>): Promise<void> {
    const { documentId } = job.data;

    const doc = await this.docs.findOne({ where: { id: documentId } });
    if (!doc) throw new Error(`Document ${documentId} not found`);

    try {
      await this.docs.update(doc.id, { status: DocumentStatus.PARSING });

      const parsed = await this.parser.parse(doc.filePath, doc.mimeType);
      const tree = this.structure.buildTree(parsed.text);

      await this.docs.update(doc.id, { status: DocumentStatus.SUMMARIZING });
      await this.persistTree(tree, doc, null);

      await this.docs.update(doc.id, { status: DocumentStatus.READY });
    } catch (err) {
      await this.docs.update(doc.id, {
        status: DocumentStatus.FAILED,
        errorMessage: (err as Error).message,
      });
      throw err;
    }
  }

  private async persistTree(
    raw: RawNode,
    doc: Document,
    parent: DocNode | null,
  ): Promise<DocNode> {
    const isLeaf = raw.children.length === 0;

    const summary = await this.summarizer.summarize(raw.title, raw.content);

    const node = this.nodes.create({
      document: doc,
      parent: parent ?? undefined,
      title: raw.title,
      summary,
      depth: raw.depth,
      position: raw.position,
    });
    const savedNode = await this.nodes.save(node);

    if (isLeaf && raw.content) {
      const rawChunks = this.chunker.chunk(raw.content);
      const chunkEntities = rawChunks.map((rc) =>
        this.chunks.create({
          node: savedNode,
          nodeId: savedNode.id,
          chunkText: rc.text,
          position: rc.position,
        }),
      );
      await this.chunks.save(chunkEntities);
    }

    for (const child of raw.children) {
      await this.persistTree(child, doc, savedNode);
    }

    return savedNode;
  }
}
