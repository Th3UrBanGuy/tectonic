# 01 · System Architecture

## 1. High-Level System Context

Tect0nic uses a three-tier web architecture separating the interactive React/Canvas presentation tier, a hardened Express API gateway, and a managed Neon PostgreSQL database.

```mermaid
flowchart LR
    U["Visitor / Browser"] -->|"HTTPS / Localhost:3001"| V["Vite Dev Server / Static CDN"]
    V -->|"/api/* Proxy"| API["Node.js + Express API (:3002)"]
    API -->|"TLS + IPv4 Pool (pg)"| DB[("Neon PostgreSQL (neondb)")]
    U -->|"localStorage"| LS["Theme & Saved Palettes"]
```

## 2. Container & Module Breakdown

| Layer | Directory / Entry | Responsibility |
| :--- | :--- | :--- |
| **Presentation** | `src/App.tsx`, `src/components/*` | WebGL/2D hero stage, 5-card project fan deck, Effect 7 client logo accordion, Wings showcase, Company & Contact portals |
| **State & Hydration** | `src/context/SiteDataContext.tsx` | Fetches `/api/bootstrap` on mount and distributes live DB entities across all views |
| **Theme Engine** | `src/utils/themeSystem.ts` | Computes WCAG-aware contrast tokens (`--tc-bg`, `--tc-ink`, `--tc-accent`, `--tc-surface`, `--tc-card`) and persists custom palettes |
| **API Gateway** | `server/index.ts`, `server/security.ts` | Security headers, CORS allowlist, rate limiting, request validation, static `dist/` serving in production |
| **Data Access** | `server/db.ts`, `server/queries.ts` | IPv4-first TLS connection pool to Neon, parameterized queries, relational-to-UI DTO mapping |

## 3. Runtime Request Lifecycle

```mermaid
sequenceDiagram
    participant Browser
    participant Vite as Vite / Express
    participant API as Express Router
    participant DB as Neon PostgreSQL

    Browser->>Vite: GET /
    Vite-->>Browser: index.html (with inline theme boot script)
    Browser->>API: GET /api/bootstrap
    API->>DB: Parallel SELECTs (projects, wings, leadership, partners, industries, roadmap, settings, socials)
    DB-->>API: Relational + JSONB rows
    API-->>Browser: 200 OK { ok: true, data }
    Browser->>API: POST /api/contact (validated & sanitized)
    API->>DB: INSERT INTO contact_submissions (...) RETURNING id
    DB-->>API: { id }
    API-->>Browser: 201 Created { ok: true, referenceId: "TEC-0012" }
```
