import { Injectable } from '@nestjs/common';
import { OllamaService } from '../ollama/ollama.service';

@Injectable()
export class SummarizerService {
  constructor(private readonly ollama: OllamaService) {}

  async summarize(title: string, content: string): Promise<string> {
    const prompt = `You are a document analyst. Summarize the following section in 1-2 sentences. Be concise and factual. Return only the summary, no preamble.

Section title: ${title}

Content:
${content.slice(0, 2000)}`;

    const summary = await this.ollama.generate(prompt);
    return summary.trim();
  }
}
