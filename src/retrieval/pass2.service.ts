import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export interface RetrievedChunk {
  id: string;
  chunkText: string;
  nodeId: string;
  nodeTitle: string;
  score: number;
}

@Injectable()
export class Pass2Service {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async search(query: string, nodeIds: string[]): Promise<RetrievedChunk[]> {
    if (nodeIds.length === 0) return [];

    const rows = await this.dataSource.query(
      `
      SELECT
        dc.id,
        dc.chunk_text,
        dc.node_id,
        dn.title AS node_title,
        (
          similarity(dc.chunk_text, $1) * 0.4 +
          ts_rank(dc.search_vector, plainto_tsquery('english', $2)) * 0.6
        ) AS score
      FROM doc_chunks dc
      JOIN doc_nodes dn ON dc.node_id = dn.id
      WHERE dc.node_id = ANY($3::uuid[])
        AND (
          similarity(dc.chunk_text, $1) > 0.05
          OR dc.search_vector @@ plainto_tsquery('english', $2)
        )
      ORDER BY score DESC
      LIMIT 5
      `,
      [query, query, nodeIds],
    );

    return rows.map((r: any) => ({
      id: r.id,
      chunkText: r.chunk_text,
      nodeId: r.node_id,
      nodeTitle: r.node_title,
      score: parseFloat(r.score),
    }));
  }
}
