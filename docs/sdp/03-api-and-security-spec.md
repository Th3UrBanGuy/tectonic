# 03 · API & Security Specification

## 1. REST API Endpoints

### `GET /api/health`
Verifies Express process availability and live PostgreSQL connectivity (`SELECT 1`).
- **Response (`200 OK`):** `{ "ok": true, "db": "connected" }`

### `GET /api/bootstrap`
Returns the aggregated, strongly typed site payload in a single parallel query batch.
- **Caching:** `Cache-Control: public, max-age=30, stale-while-revalidate=120`
- **Response (`200 OK`):** `{ "ok": true, "data": { projects, partners, industries, clientProfiles, wings, company, contact, hero } }`

### `POST /api/contact`
Validates, sanitizes, and persists a contact inquiry into `public.contact_submissions`.
- **Rate Limit:** 10 requests per 15 minutes per IP.
- **Request Body:** `{ name, email, phone?, wing, scope, message }`
- **Response (`201 Created`):** `{ "ok": true, "referenceId": "TEC-0010" }`
- **Validation Error (`400 Bad Request`):** `{ "ok": false, "error": "..." }`

---

## 2. Security Controls (`server/security.ts`)

| Control | Implementation | Purpose |
| :--- | :--- | :--- |
| **HTTP Headers** | `helmet()` + `app.disable('x-powered-by')` | Mitigates clickjacking, MIME sniffing, and fingerprinting |
| **CORS Policy** | Strict origin allowlist (`ALLOWED_ORIGINS`) | Blocks unauthorized cross-origin API reads/writes |
| **Rate Limiting** | `apiRateLimiter` (120/min) + `contactRateLimiter` (10/15m) | Prevents scraping bursts and contact form spam |
| **SQL Injection** | Parameterized `$1..$N` queries exclusively | Eliminates SQL injection across all read/write paths |
| **XSS Sanitization** | `sanitizePlainText()` strips `< >` and control chars | Neutralizes stored XSS payloads before DB insertion |
| **Payload Cap** | `express.json({ limit: '32kb' })` | Prevents oversized JSON body DoS |
| **Secrets Hygiene** | `.env` excluded via `.gitignore` (`.env*`, `!.env.example`) | Ensures `DATABASE_URL` is never committed or bundled to client |
| **Error Masking** | Centralized `errorHandler` | Never exposes raw SQL, hostnames, or stack traces to clients |
