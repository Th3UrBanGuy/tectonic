# 04 · Frontend Design System & Responsive Architecture

## 1. Component Architecture

```text
App.tsx
├── SiteDataProvider (src/context/SiteDataContext.tsx)
├── Header (Sticky 3-Zone Top Bar + ThemeDropdown)
├── Home View
│   ├── TectonicCanvasStage (WebGL Smoke + 2D Halftone Ink/Lift + TechStackSpiral)
│   ├── ProjectsFanSection (5-Card Spiral Fan Deck + Full-Screen Case Study Sheet + Links)
│   ├── ClientsSection (Effect 7 Logo Accordion + Client Profile Sheet + Partners & Industries)
│   └── WingsSection (Floating Sculptural Marks + Wing Overview Sheet)
├── CompanyPage (About + Stats + Pillars + Co-Founders + Roadmap + Certifications)
└── ContactPage (Chattogram HQ + Guided Protocol Form -> POST /api/contact)
```

## 2. Theme Token Engine (`src/utils/themeSystem.ts`)
- **Live CSS Variables:** `--tc-bg`, `--tc-band`, `--tc-surface`, `--tc-card`, `--tc-header-bg`, `--tc-ink`, `--tc-muted`, `--tc-border`, `--tc-accent`, `--tc-accent-text`, `--tc-radius`.
- **Automatic Contrast:** `getRelativeLuminance(bg)` dynamically switches `--tc-ink`, `--tc-muted`, and `--tc-border` between light and dark palettes.
- **User Persistence:** Active config saved in `tectonic-theme-config-v1` and custom named palettes in `tectonic-saved-themes-v1`, applied pre-paint via inline script in `index.html`.

## 3. Phone & Responsive Optimization
- **Effect 7 Client Accordion (`ClientsSection.tsx`):**
  - **Mobile (`< 640px`):** Vertical flex accordion (`min-h-[44px]` touch bars) expanding vertically to display the client's logo, overview, and CTA without cramped horizontal strips.
  - **Tablet/Desktop (`>= 640px`):** Horizontal flex accordion (`flex-grow: 6.2`) with live `requestAnimationFrame` canvas-measured `CLIENTELE` bottom letters.
- **Sheets & Modals (`ProjectsFanSection`, `ClientsSection`, `WingsSection`):**
  - Mobile uses `content-start items-start` with `pt-16 pb-24` so tall cards never clip at the top of `360px–430px` viewports.
  - Bottom stepper bar uses `max-w-[calc(100vw-24px)]` and `truncate` to prevent horizontal overflow.
  - Closed sheets enforce `inert={!open}` and `invisible` so background focus traps never occur.
- **Motion Accessibility:** Respects `prefers-reduced-motion` globally via `<MotionConfig>` and CSS media rules.
