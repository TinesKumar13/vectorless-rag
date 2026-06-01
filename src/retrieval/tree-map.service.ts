import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DocNode } from '../database/entities/doc-node.entity';

export interface NodeSummary {
  id: string;
  title: string;
  summary: string;
  depth: number;
  position: number;
  parentId: string | null;
}

@Injectable()
export class TreeMapService {
  constructor(
    @InjectRepository(DocNode)
    private readonly nodes: Repository<DocNode>,
  ) {}

  async getTreeMap(documentId: string): Promise<NodeSummary[]> {
    const nodes = await this.nodes.find({
      where: { document: { id: documentId } },
      order: { depth: 'ASC', position: 'ASC' },
    });

    return nodes.map((n) => ({
      id: n.id,
      title: n.title,
      summary: n.summary,
      depth: n.depth,
      position: n.position,
      parentId: n.parent ? n.parent.id : null,
    }));
  }
}
