import { Injectable } from '@nestjs/common';
import { TreeMapService } from './tree-map.service';
import { Pass1Service } from './pass1.service';
import { Pass2Service, RetrievedChunk } from './pass2.service';

@Injectable()
export class RetrievalService {
  constructor(
    private readonly treeMap: TreeMapService,
    private readonly pass1: Pass1Service,
    private readonly pass2: Pass2Service,
  ) {}

  async retrieve(query: string, documentId: string): Promise<RetrievedChunk[]> {
    const tree = await this.treeMap.getTreeMap(documentId);
    if (tree.length === 0) return [];

    const nodeIds = await this.pass1.getRelevantNodeIds(query, tree);
    if (nodeIds.length === 0) return [];

    return this.pass2.search(query, nodeIds);
  }
}
