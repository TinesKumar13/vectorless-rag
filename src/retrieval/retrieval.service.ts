import { Injectable } from '@nestjs/common';
import { TreeMapService, NodeSummary } from './tree-map.service';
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

    const selectedIds = await this.pass1.getRelevantNodeIds(query, tree);
    if (selectedIds.length === 0) return [];

    // Expand selected top-level nodes to include all their descendants so
    // Pass 2 searches chunks at every depth under the matched sections.
    const nodeIds = this.expandWithDescendants(tree, selectedIds);
    return this.pass2.search(query, nodeIds);
  }

  private expandWithDescendants(
    tree: NodeSummary[],
    selectedIds: string[],
  ): string[] {
    const childrenOf = new Map<string, string[]>();
    for (const node of tree) {
      if (node.parentId) {
        if (!childrenOf.has(node.parentId)) childrenOf.set(node.parentId, []);
        childrenOf.get(node.parentId)!.push(node.id);
      }
    }

    const result = new Set<string>(selectedIds);
    const queue = [...selectedIds];
    while (queue.length > 0) {
      const id = queue.shift()!;
      for (const child of childrenOf.get(id) ?? []) {
        if (!result.has(child)) {
          result.add(child);
          queue.push(child);
        }
      }
    }
    return [...result];
  }
}
