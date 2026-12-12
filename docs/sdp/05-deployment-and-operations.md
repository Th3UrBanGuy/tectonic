# 05 · Deployment & Operations Runbook

## 1. Environment Configuration
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `DATABASE_URL` to your Neon PostgreSQL pooler connection string (`sslmode=require`), `API_PORT=3002`, and `ALLOWED_ORIGINS`.

## 2. Local Development
Run both the Node.js API server and Vite frontend dev server (Vite proxies `/api` to `http://localhost:3002`):
```bash
npm install
npm run server   # Starts Express API on :3002
npm run dev      # Starts Vite on :3000 (or next free port)
```

## 3. Production Build & Serve
```bash
npm run build    # Compiles client bundle to dist/ and copies src/assets/
npm run start    # Starts Express API + serves dist/ static bundle
```

## 4. Verification Matrix

| Check | Command | Expected Result |
| :--- | :--- | :--- |
| **TypeScript Check** | `npm run lint` | Exit `0` (0 errors) |
| **Unit Test Suite** | `npm test` | 24/24 tests passing (`tsx --test src/utils/*.test.ts`) |
| **Production Build** | `npm run build` | `dist/` bundle + assets generated cleanly |
| **API Health** | `GET /api/health` | `200 OK` `{ "ok": true, "db": "connected" }` |
| **Bootstrap Payload** | `GET /api/bootstrap` | `200 OK` with 9 projects, 8 industries, 6 partners, 4 roadmap items, 2 wings |
