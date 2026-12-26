# FocusFlow Documentation

> **Stack:** Node.js · Prisma · PostgreSQL (Supabase) · Render · Vanilla JS (`script.js`)
> **Goal:** Pragmatic full-stack CRUD with clean boundaries, incremental refactoring, and zero premature over-engineering.

---

## 1. System Format
- **Primary Source of Truth:** PostgreSQL via Prisma.
- **Client Cache / Fallback:** `localStorage`
  - Strictly a backup/fallback copy during migration, offline states, or failed requests.
  - Synced whenever tasks are fetched or updated (without clobbering on transient errors).
- **Identifiers:** Use durable `task.id` (UUIDv7) for all mutations (`PATCH`, `DELETE`, card actions). Avoid array indices (`data-index`) for mutations.

## 2. Security Boundaries
- **SQL Injection:** Handled by parameterized Prisma queries.
- **XSS Protection:** Enforced at the DOM render boundary (escaping / `textContent`).
  - Do **not** HTML-encode or sanitize user strings on DB writes (avoids double-encoding).
  - Keep API responses as `application/json` with `X-Content-Type-Options: nosniff` and sensible body-size limits.

## 3. Standard Formatting & API Contracts
- **Envelopes:**
  - Tasks: `{ "tasks": [...] }`
  - App metadata/state: `{ "appData": {...} }`
- **Shared Helpers:** Keep normalization (`formatTask`), type coercion (`"1"` vs `1`), and envelope unwrapping in one predictable place.
- **CRUD Expectations:**
  - `GET`: Returns normalized `{ tasks }` (and `{ appData }` where applicable).
  - `POST`: Validates required fields, writes via Prisma, returns created task/envelope.
  - `PATCH`: Validates payload (rejects invalid/malformed updates cleanly), updates by `task.id`, returns updated task.
  - `DELETE`: Deletes by `task.id`; returns empty/204 on success (consistent error on missing/failure).

## 4. Codebase & Commenting Rules
- **Target `script.js` Split:** API layer · Normalization & `localStorage` helpers · State/sync · Render & delegated events (`data-id`).
- **Comments:** Document invariants, boundaries, and intentional debt—not line-by-line narration:
  - `// Boundary: Unwraps { tasks }; throws on non-2xx before cache fallback.`
  - `// Security: Raw DB text via Prisma; escape at DOM render boundary.`
  - `// Invariant: Reverse loop so Array.splice does not skip indices.`
  - `// TODO (post-CRUD): Remove data-index fallback once all actions use task.id.`

## 5. To-Do List
- [ ] Finish `PATCH` and `DELETE` with `task.id` targeting
- [ ] Run 10–15 min local `POST` sanity checks (stringified `"1"`, missing fields, extra keys, `<script>alert(1)</script>` raw-store + DOM-escape check)
- [ ] Clean up `script.js` (cap focused hardening at ~30–45 min)
  - [ ] Align all functions with normalized envelopes
  - [ ] Replace remaining `data-index` mutations with UUIDv7 `task.id`
  - [ ] Keep `taskList` and server state synced cleanly
  - [ ] Split oversized `renderToDoList()` responsibilities if needed
  - [ ] Add boundary/invariant comments and fix typos (`normalized`, `UUIDv7`)
- [ ] Cut over to Supabase Postgres & Render
  - [ ] Use Supabase pooler connection string (watch IPv4/IPv6 & SSL settings)
  - [ ] Verify env vars, CORS, and `GET` / `POST` / `PATCH` / `DELETE` + hard reload smoke test
- [ ] Post-deploy failure-injection pass (2–3 hr block only after live traffic works)

## 6. Next-Project Starter Skeleton
1. Entity shape + durable `id` and core types.
2. One envelope contract (`{ tasks }`, `{ appData }`, errors).
3. DB-first ownership (`localStorage` strictly optional cache).
4. Escaping boundary rule (raw DB writes, DOM-escaped renders).