# TECTONIC

Company website and portal for TECTONIC: a React + Vite frontend and an Express API backed by PostgreSQL.

## Requirements

- Node.js 20 or newer
- A PostgreSQL database (Neon or any PostgreSQL host)

## Setup

1. Install dependencies:
   ```bash
   npm ci
   ```
2. Copy `.env.example` to `.env` and fill in the values:
   - `DATABASE_URL` — PostgreSQL connection string (`sslmode=require` for hosted databases).
   - `AUTH_SECRET` — random secret that signs session cookies. Use at least 32 bytes (`openssl rand -hex 32`).
   - `ALLOWED_ORIGINS` — optional comma-separated CORS origins for local development.
   - `GEMINI_API_KEY` — optional. Enables CV analysis features.
3. Create the database tables listed in `docs/sdp/02-database-schema-and-mapping.md`. The server creates the `spotlight_posts` table automatically.

## Local development

Run the API and the Vite dev server in two terminals:

```bash
npm run server   # Express API on :3002
npm run dev      # Vite on :3000, proxies /api to :3002
```

## Checks

```bash
npm run lint     # TypeScript type check
npm test         # Unit tests
npm run build    # Production build to dist/
```

## Production (self-hosted Node)

```bash
npm run build
npm start        # Express API + serves dist/ on API_PORT (default 3002)
```

Set `DATABASE_URL` and `AUTH_SECRET` in the environment. Put the server behind a TLS-terminating proxy.

## Deployment on Vercel

1. Import the repository in Vercel.
2. Set the environment variables `DATABASE_URL`, `AUTH_SECRET`, and (optional) `GEMINI_API_KEY` in the project settings.
3. Deploy. `vercel.json` builds the frontend to `dist/` and routes `/api`, SEO files, and AI-crawler page requests to the Express function in `api/index.ts`.

Health check: `GET /api/health` returns `{ "ok": true, "db": "connected" }`.
