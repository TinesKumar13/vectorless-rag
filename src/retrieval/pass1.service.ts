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
    const treeText = treeMap
      .map((n) => `[${n.id}] ${'  '.repeat(n.depth)}${n.title}: ${n.summary}`)
      .join('\n');

    const prompt = `You are a document retrieval assistant. Given a user query and a document outline, return the IDs of sections most likely to contain the answer.

User query: "${query}"

Document outline:
${treeText}

Return ONLY a JSON array of section IDs. Example: ["id1", "id2"]
No explanation, no markdown, just the JSON array.`;

    try {
      const response = await this.ollama.generate(prompt);
      const match = response.match(/\[[\s\S]*?\]/);
      if (!match) return treeMap.map((n) => n.id);
      const ids: string[] = JSON.parse(match[0]);
      return ids.filter((id) => treeMap.some((n) => n.id === id));
    } catch {
      return treeMap.map((n) => n.id);
    }
  }
}
