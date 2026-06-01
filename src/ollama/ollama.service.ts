import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class OllamaService {
  private readonly baseUrl: string;
  private readonly model: string;

  constructor(private config: ConfigService) {
    this.baseUrl = config.get<string>('OLLAMA_URL');
    this.model = config.get<string>('OLLAMA_MODEL');
  }

  async generate(prompt: string, maxTokens = 512): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 240_000);

    try {
      const res = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          prompt,
          stream: false,
          options: { num_predict: maxTokens },
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(
          `Ollama request failed: ${res.status} ${res.statusText}`,
        );
      }

      const data = (await res.json()) as { response: string };
      return data.response;
    } finally {
      clearTimeout(timer);
    }
  }
}
