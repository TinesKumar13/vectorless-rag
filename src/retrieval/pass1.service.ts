import { Injectable } from '@nestjs/common';
import { OllamaService } from '../ollama/ollama.service';
import { NodeSummary } from './tree-map.service';

@Injectable()
export class Pass1Service {
  constructor(private readonly ollama: OllamaService) {}

  async getRelevantNodeIds(
    query: string,
    treeMap: NodeSummary[],
  ): Promise<string[]> {
    // Only send top-level nodes (depth 0-1) to stay within context window.
    // Descendants are expanded by the caller after selection.
    const topNodes = treeMap.filter((n) => n.depth <= 1);
    const idxToId = topNodes.map((n) => n.id);

    const treeText = topNodes
      .map(
        (n, i) =>
          `[${i}] ${'  '.repeat(n.depth)}${n.title}: ${(n.summary ?? '').slice(0, 80)}`,
      )
      .join('\n');

    const prompt = `You are a document retrieval assistant. Given a user query and a document outline, return the INDEX NUMBERS of sections most likely to contain the answer.

User query: "${query}"

Document outline:
${treeText}

Return ONLY a JSON array of index numbers. Example: [0, 2, 5]
No explanation, no markdown, just the JSON array.`;

    try {
      const response = await this.ollama.generate(prompt);
      const match = response.match(/\[[\s\S]*?\]/);
      if (!match) return treeMap.map((n) => n.id);
      const indices: number[] = JSON.parse(match[0]);
      return indices
        .filter((i) => typeof i === 'number' && i >= 0 && i < idxToId.length)
        .map((i) => idxToId[i]);
    } catch {
      return treeMap.map((n) => n.id);
    }
  }
}
