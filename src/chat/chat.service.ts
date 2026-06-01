import { Injectable } from '@nestjs/common';
import { OllamaService } from '../ollama/ollama.service';
import { RetrievalService } from '../retrieval/retrieval.service';
import { RetrievedChunk } from '../retrieval/pass2.service';

export interface ChatResponse {
  answer: string;
  sources: Array<{
    nodeTitle: string;
    chunkText: string;
    score: number;
  }>;
}

@Injectable()
export class ChatService {
  constructor(
    private readonly retrieval: RetrievalService,
    private readonly ollama: OllamaService,
  ) {}

  async chat(query: string, documentId: string): Promise<ChatResponse> {
    const chunks = await this.retrieval.retrieve(query, documentId);

    if (chunks.length === 0) {
      return {
        answer:
          'I could not find relevant information in this document to answer your question.',
        sources: [],
      };
    }

    const context = this.assembleContext(chunks);

    const prompt = `You are a helpful assistant. Answer the user's question using ONLY the context provided below.
If the context does not contain enough information, say so clearly. Be concise and factual.

Context:
${context}

Question: ${query}

Answer:`;

    const answer = await this.ollama.generate(prompt);

    return {
      answer: answer.trim(),
      sources: chunks.map((c) => ({
        nodeTitle: c.nodeTitle,
        chunkText: c.chunkText,
        score: c.score,
      })),
    };
  }

  private assembleContext(chunks: RetrievedChunk[]): string {
    return chunks
      .map(
        (c, i) =>
          `[${i + 1}] From "${c.nodeTitle}":\n${c.chunkText.slice(0, 500)}`,
      )
      .join('\n\n');
  }
}
