# Technical Interview Preparation — Hard Skills

Technical review checklist grounded in [`source-of-truth/personal-professional-profile.md`](../source-of-truth/personal-professional-profile.md) and [`source-of-truth/evidence-ledger.md`](../source-of-truth/evidence-ledger.md).

## Data Structures & Algorithms

### Key Topics to Review
- Arrays, Strings, Hash Maps
- Linked Lists, Stacks, Queues
- Trees (Binary Trees, BST, Tries)
- Graphs (BFS, DFS)
- Sorting and Searching algorithms
- Dynamic Programming
- Sliding Window, Two Pointers patterns

Reference: [`knowledge-base/algorithms/README.md`](../knowledge-base/algorithms/README.md)

## System Design

### Key Topics to Review
- Scalability fundamentals (horizontal vs. vertical scaling)
- Load balancers, CDN, caching layers
- Database design (SQL vs NoSQL, sharding, replication)
- API design (REST, GraphQL)
- Microservices vs monolith tradeoffs
- Event-driven architecture, message queues
- CAP theorem, eventual consistency

Reference: [`knowledge-base/system-design-interview/`](../knowledge-base/system-design-interview/)

## Language / Framework Deep Dives

### TypeScript, Angular, React Rendering & Virtualization
- **Angular & legacy migrations:** **AngularJS** to **Angular** dual-environment coexistence via **Webpack**, module/package compatibility, **NgRx** feature stores (actions/effects), and **RxJS** observables (`E-010`, `E-012`, `E-013`, `E-017`)
- **React 18 rendering & profiling:** Fiber flame graphs, commit duration diagnosis, `React.memo`, `useCallback`, avoiding cascade re-renders, CSS-only hover state (`group-hover`) vs `useState` (`E-004`)
- **Large lists & loading performance:** **TanStack Virtual** row virtualization with infinite scroll, shell-first rendering, **Vite** code splitting, intent-aware/idle route preloading, Save-Data/slow-network guards (`E-004`, `E-022`, `E-023`, `E-024`)
- **UI architecture & accessibility:** **SOLID** / **Clean Architecture** modular frontends, **W3C Accessibility** standards, image priority and intrinsic sizing (`E-011`, `E-012`, `E-024`)
- Reference: [`GBDEV-230 frontend optimization report`](../source-of-truth/evidence/gashub/gbdev-230-frontend-optimization-brag.md)

### Node.js, NestJS, Deno, PostgreSQL, RLS & Query Profiling
- **Backend architecture:** **NestJS**, **Node.js**, **Deno** edge functions, **Zod** input validation at API boundaries, layered separation (use cases, repositories, **Unit of Work** transactions) (`E-006`)
- **PostgreSQL & Supabase:** **RLS** policy design, merging sequential `drizzle.rls()` transactions, **Drizzle ORM** migrations from Supabase JS client, avoiding partial writes (`E-006`, `E-008`)
- **Performance profiling:** Execution waterfall mapping, `Promise.all` parallelization of independent calls, `EXPLAIN ANALYZE` query plans, sequential scans vs composite indexing (`E-003`)
- Reference: [`Products endpoint performance analysis`](../source-of-truth/evidence/gashub/products-endpoint-performance-analysis.md)

### Testing & CI/CD
- **Automated testing:** **Jest**, **Testing Library** (unit/component), **Jasmine** / **Karma**, **Playwright** (E2E and production-build asset checks), **pgTAP** (database tests) (`E-007`, `E-010`, `E-012`, `E-022`)
- **Delivery & cloud:** **GitHub Actions**, **GitLab CI**, linters, **npm** monorepos & dependency linking, **AWS Lambda** & **Amazon S3** (`E-012`, `E-014`, `E-016`)

### RAG / Hybrid Retrieval Fundamentals (Personal / Course Projects — Familiarity)
> Scope note: Personal/course project familiarity only (`E-019`, `E-020`, `E-025`), not professional production AI deployment.

- **Stack & retrieval flow:** **Python**, **FastAPI**, **Qdrant** hybrid collections (dense + sparse/BM25 embeddings), **Reciprocal Rank Fusion (RRF)**, **ColBERT** reranking, **Groq API** LLM integration
- **System boundaries & limits:** Handling unindexed queries/refusals, latency tradeoffs across retrieval and streaming generation, separating single-run demos from benchmarked evaluation
- Reference: [`SEC-filings RAG demo notes`](../source-of-truth/evidence/sec-filings-rag/sec-filings-rag-demo-brag.md)

## Coding Practice Log

<!-- Add completed problems as you practice. -->

| Problem | Source | Difficulty | Date | Notes |
|---------|--------|------------|------|-------|
