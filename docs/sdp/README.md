# Tect0nic Software Design & Architecture Plan (SDP)

**Project:** Tect0nic Platform (`tect0nic`)  
**Standard:** Software Design Plan (SDP)  
**Environment:** React 19 + TypeScript + Vite 8 + Express + Neon PostgreSQL  
**Status:** Production-Ready & Live-Verified  

---

## 1. Document Index

| Document | Scope |
| :--- | :--- |
| [01-system-architecture.md](./01-system-architecture.md) | System context, container/component diagrams, runtime topology, data flow |
| [02-database-schema-and-mapping.md](./02-database-schema-and-mapping.md) | Neon PostgreSQL inventory (28 tables), ER diagram, DB-to-UI mapping matrix |
| [03-api-and-security-spec.md](./03-api-and-security-spec.md) | REST API contracts, Helmet/CORS/Rate-limiting, XSS sanitization, secrets hygiene |
| [04-frontend-design-system.md](./04-frontend-design-system.md) | Component hierarchy, theme token engine, mobile-first layout, accessibility |
| [05-deployment-and-operations.md](./05-deployment-and-operations.md) | Local dev & production runbooks, health checks, test/verification matrix |

---

## 2. Architectural Principles

1. **Database-First Preservation**: All 28 existing tables in Neon PostgreSQL (`neondb`) are preserved without destructive DDL migrations. The Node.js API layer transforms relational and JSONB columns into strongly typed frontend contracts.
2. **Defense-in-Depth Security**: Parameterized SQL (`$1..$N`), strict CORS allowlist, Helmet headers, two-tier rate limiting, HTML/control-character sanitization, and zero secret exposure (`DATABASE_URL` isolated in `.env`).
3. **Resilient Hydration**: The React frontend renders immediately with typed defaults and hydrates live from `GET /api/bootstrap`, ensuring zero layout shift and graceful degradation.
4. **User-Owned Aesthetic**: Dynamic CSS custom-property theme engine (`--tc-*`) with custom Background, Accent, and Text/Ink pickers, persistent `localStorage` saved palettes, and zero-flash boot application.
