# Vectorless RAG Engine

A document question-answering system that retrieves relevant content without embeddings or a vector database. Built on a two-pass retrieval approach — LLM navigation over a document tree (Pass 1) followed by hybrid Postgres trigram + full-text search (Pass 2).

No embedding model. No vector DB. Everything runs locally in Docker.

---

## How It Works

When you upload a document, the system:
1. Extracts text from PDF or DOCX
2. Detects headings and builds a hierarchical section tree
3. Generates a short Ollama summary for each section and stores it
4. Splits leaf sections into 500-word overlapping chunks saved to Postgres

When you send a query:
- **Pass 1** — the LLM reads only the stored section summaries (the outline) and returns the IDs of sections likely to contain the answer
- **Pass 2** — Postgres runs a hybrid trigram similarity + full-text search scoped exclusively to those sections, scoring chunks as `trigram * 0.4 + fts * 0.6`
- The top 5 chunks are assembled into a context prompt and Ollama generates the final answer with source citations

---

## Tech Stack

| Layer | Technology |
|---|---|
| API Framework | NestJS (Node.js + TypeScript) |
| ORM | TypeORM (migrations only) |
| Background Jobs | BullMQ + Redis |
| PDF Parsing | pdf-parse |
| DOCX Parsing | mammoth |
| Local LLM | Ollama (llama3.1:8b) |
| Database | Postgres 16 with pg_trgm + tsvector |
| Infrastructure | Docker Compose |

---

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) — the only thing you need to install. Postgres, Redis, and Ollama all run in containers.
- Node.js 18+ — for running the NestJS API locally

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-username/vectorless-rag.git
cd vectorless-rag
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

The defaults in `.env.example` work out of the box with the Docker Compose setup — no changes needed.

### 3. Start the infrastructure

```bash
docker compose up -d
```

This starts Postgres 16, Redis, and Ollama. Wait about 30 seconds for all containers to be healthy.

### 4. Pull the LLM model

```bash
docker compose exec ollama ollama pull llama3.1:8b
```

This downloads the llama3.1:8b model (~4.7 GB). It only runs once — the model is stored in a Docker volume and persists across restarts.

### 5. Install dependencies

```bash
npm install
```

### 6. Run database migrations

```bash
npm run migration:run
```

Creates the `documents`, `doc_nodes`, and `doc_chunks` tables with GIN indexes for trigram and full-text search.

### 7. Start the API

```bash
npm run start:dev
```

The server starts at `http://localhost:3000`.

---

## Using the API

### Upload a document

```bash
curl -X POST http://localhost:3000/documents \
  -F "file=@/path/to/your/document.pdf"
```

Response:
```json
{
  "id": "abc-123",
  "filename": "document.pdf",
  "status": "pending"
}
```

Accepted formats: PDF and DOCX, up to 20 MB.

### Poll ingestion status

```bash
curl http://localhost:3000/documents/abc-123
```

The `status` field progresses through: `pending` → `parsing` → `summarizing` → `ready`

The `summarizing` step takes the longest — Ollama generates a summary for each detected section. A 10-page document with 8 sections typically takes 1–2 minutes depending on your hardware.

### Ask a question

Once status is `ready`:

```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"query": "What is the monthly salary?", "documentId": "abc-123"}'
```

Response:
```json
{
  "answer": "The monthly fixed salary is RM 3,000 during the 3-month probation period, increasing to RM 3,200 upon successful confirmation.",
  "sources": [
    {
      "nodeTitle": "COMPENSATION",
      "chunkText": "Monthly Fixed Salary: RM 3,000...",
      "score": 0.87
    }
  ]
}
```

### List all documents

```bash
curl http://localhost:3000/documents
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/documents` | Upload a PDF or DOCX file |
| `GET` | `/documents` | List all uploaded documents |
| `GET` | `/documents/:id` | Get a document and its ingestion status |
| `POST` | `/chat` | Query a document and get an answer with sources |

### POST /chat — Request body

```json
{
  "query": "string (required)",
  "documentId": "UUID (required)"
}
```

---

## Project Structure

```
src/
├── ollama/              # Ollama HTTP client wrapper (global module)
├── database/
│   ├── entities/        # Document, DocNode, DocChunk TypeORM entities
│   └── migrations/      # Schema migrations
├── documents/           # Upload + status endpoints
├── ingestion/           # BullMQ worker + pipeline services
│   ├── parser.service       # PDF and DOCX extraction
│   ├── structure.service    # Heading detection + tree builder
│   ├── chunker.service      # 500-word overlapping chunks
│   ├── summarizer.service   # Ollama summary per section
│   └── ingestion.processor  # BullMQ WorkerHost orchestrator
├── retrieval/           # Two-pass retrieval engine
│   ├── tree-map.service     # Fetches node summaries from DB
│   ├── pass1.service        # LLM navigation over section outline
│   ├── pass2.service        # Hybrid trigram + FTS Postgres query
│   └── retrieval.service    # Orchestrates Pass 1 → Pass 2
└── chat/                # Context assembly + final answer generation
```

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | Postgres connection string | `postgres://rag_user:rag_pass@localhost:5433/rag_db` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `OLLAMA_URL` | Ollama server URL | `http://localhost:11434` |
| `OLLAMA_MODEL` | Model name to use | `llama3.1:8b` |
| `UPLOAD_DIR` | Directory for uploaded files | `./uploads` |

---

## Rate Limiting

The API enforces a limit of **20 requests per 60 seconds** per IP address across all endpoints.

---

## Future Upgrade Path

If trigram + FTS retrieval quality is insufficient, a vector embedding column can be added to `doc_chunks` as a third scoring signal in Pass 2 — without changing the ingestion pipeline, the tree structure, or the API surface:

```sql
ALTER TABLE doc_chunks ADD COLUMN embedding vector(1536);
CREATE INDEX ON doc_chunks USING ivfflat (embedding vector_cosine_ops);
```

---

## License

MIT
