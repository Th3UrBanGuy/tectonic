# 02 · Database Schema & Mapping Specification

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    PROJECTS {
        int id PK
        text title
        text slug
        text category
        text client_name
        text challenge_desc
        text solution_desc
        text impact_desc
        text approach_desc
        text image_url
        jsonb results_metrics
    }
    WINGS {
        int id PK
        text slug
        text name
        text team_name
        jsonb tech_stack
        jsonb features
        jsonb team_timeline
        jsonb team_achievements
    }
    LEADERSHIP {
        int id PK
        text name
        text role
        text bio
        text image_url
        jsonb social_links
    }
    PARTNERS {
        int id PK
        text name
        text category
        text description
        timestamp since_date
        boolean is_active
    }
    INDUSTRIES {
        int id PK
        text slug
        text name
        text description
    }
    ROADMAP_ITEMS {
        int id PK
        text quarter
        int year
        text title
        int progress
        text status
    }
    CONTACT_SUBMISSIONS {
        int id PK
        text name
        text email
        text phone
        text subject
        text message
        text status
        timestamp created_at
    }
```

## 2. Database-to-UI Mapping Matrix

All 28 tables in `public` remain unmodified. Active tables consumed by `server/queries.ts`:

| PostgreSQL Table | Rows | Consuming UI Component | Mapped Fields |
| :--- | :---: | :--- | :--- |
| `projects` | 9 | `ProjectsFanSection`, `ClientsSection` | `title`, `client_name`, `category`, `challenge_desc`, `solution_desc`, `impact_desc`, `approach_desc`, `image_url`, `results_metrics` (`liveUrl`, `docsUrl`, `repoUrl`) |
| `wings` | 2 | `WingsSection` | `team_name`, `team_subtitle`, `team_purpose`, `tech_stack`, `features`, `team_timeline`, `team_achievements` |
| `leadership` | 4 | `CompanyPage` | `name`, `role`, `bio`, `social_links.website` |
| `partners` | 6 | `ClientsSection` | `name`, `category`, `description`, `since_date` |
| `industries` | 8 | `ClientsSection` | `name`, `slug`, `description` |
| `company_missions` | 4 | `CompanyPage` | `title`, `description` |
| `roadmap_items` | 4 | `CompanyPage` | `quarter`, `year`, `title`, `description`, `progress`, `status` |
| `site_settings` | 9 | `TectonicCanvasStage`, `CompanyPage`, `ContactPage`, `ClientsSection` | `site_tagline`, `home_content`, `company_content` (stats + achievements), `contact_info`, `clients_profiles` (optional JSON override) |
| `social_platforms` | 3 | `ContactPage` | `platform_name`, `url` (Facebook, LinkedIn, WhatsApp) |
| `contact_submissions` | 6+ | `ContactPage` (`POST /api/contact`) | `name`, `email`, `phone`, `subject`, `message`, `status` |

## 3. Connection & Pool Configuration (`server/db.ts`)
- **Driver:** `pg.Pool` (`max: 10`, `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 15000`).
- **IPv4-First Enforcement:** `dns.setDefaultResultOrder('ipv4first')` and `net.setDefaultAutoSelectFamily(false)` prevent dual-stack IPv6 `ENETUNREACH` timeouts when connecting to Neon poolers.
- **TLS:** `ssl: { rejectUnauthorized: false }` over Neon's `sslmode=require` pooler endpoint.
