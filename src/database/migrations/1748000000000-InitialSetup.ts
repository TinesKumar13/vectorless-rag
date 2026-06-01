import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSetup1748000000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE document_status_enum AS ENUM (
        'pending', 'parsing', 'chunking', 'summarizing', 'ready', 'failed'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE documents (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        filename VARCHAR NOT NULL,
        mime_type VARCHAR NOT NULL,
        file_path VARCHAR,
        status document_status_enum NOT NULL DEFAULT 'pending',
        error_message VARCHAR,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE doc_nodes (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        parent_id UUID REFERENCES doc_nodes(id) ON DELETE CASCADE,
        title VARCHAR,
        summary TEXT,
        depth INT NOT NULL,
        position INT NOT NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE doc_chunks (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        node_id UUID NOT NULL REFERENCES doc_nodes(id) ON DELETE CASCADE,
        chunk_text TEXT NOT NULL,
        position INT NOT NULL
      )
    `);

    await queryRunner.query(`
      ALTER TABLE doc_chunks
      ADD COLUMN search_vector tsvector
        GENERATED ALWAYS AS (to_tsvector('english', chunk_text)) STORED
    `);

    await queryRunner.query(`
      CREATE INDEX idx_chunks_fts ON doc_chunks USING GIN (search_vector)
    `);

    await queryRunner.query(`
      CREATE INDEX idx_chunks_trgm ON doc_chunks USING GIN (chunk_text gin_trgm_ops)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_chunks_trgm`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_chunks_fts`);
    await queryRunner.query(`DROP TABLE IF EXISTS doc_chunks`);
    await queryRunner.query(`DROP TABLE IF EXISTS doc_nodes`);
    await queryRunner.query(`DROP TABLE IF EXISTS documents`);
    await queryRunner.query(`DROP TYPE IF EXISTS document_status_enum`);
  }
}
