# CLAUDE.md

Claude Code guidance for this repository. The shared project rules are in [AGENTS.md](./AGENTS.md); read them first. See [docs/README.md](./docs/README.md) before using a dated plan or handover.

## Commands

```bash
npm run dev      # Start development server (localhost:3000)
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint (must be clean before deploy/push)
npm run test:unit # Run Vitest unit tests
```

Use Node.js 24 (`.nvmrc`; `engines` allows 24-26) and `npm` for all package operations. Do not use `bun` or `yarn`.

## Project Snapshot

`almanya101` is a Next.js 15 application for Turks living in or moving to Germany.

- Stack: Next.js 15 (App Router), TypeScript, TailwindCSS, Supabase
- Deployment: Docker + Coolify with `output: 'standalone'` and `images.unoptimized: true`
- Repo: `github.com/ubterzioglu/last101` (main branch)
- Critical language rule: all user-facing content must be in Turkish; internal code can be in English

## Route Structure

| Route Group | URL Prefix | Purpose |
|---|---|---|
| `app/(marketing)/` | `/` | Public marketing pages |
| `app/(site)/` | `/<tool-name>` | Interactive tools |
| `app/(devuser)/` | `/devuser/<page>` | Supabase-auth dashboard |
| `app/admin/` | `/admin` | Password-protected admin panel |

Important: `(devuser)` is hidden in the URL.  
Code path: `app/(devuser)/devuser/survey/` -> URL: `/devuser/survey` (never `/devuser/devuser/survey`).

Blog (columnists): `app/(marketing)/blog/` serves `/blog`, `/blog/<title>--<uuid>`, `/blog/yazar/<slug>` and `/blog/feed.xml`. Old `/yazi-dizisi/*` URLs 308 to `/blog/*` (`lib/seo/redirects.ts`, `next.config.ts`); root author URLs like `/ubt` 308 to `/blog/yazar/<slug>` (`app/(site)/[authorSlug]/page.tsx`). The `almanya101` editorial author lives in `lib/authors.ts` (`SITE_AUTHOR`, `resolveArticleAuthor`).

## Core Coding Rules

1. Class merging: always use `cn()` from `@/lib/utils/cn`.
2. SEO metadata: use `createMetadata()` from `@/lib/seo/metadata`.
3. Article pages: use `createArticleMetadata()` instead of `createMetadata()`.
4. Internal navigation: use `Link` from `next/link`; avoid raw `<a href>` for internal links.
5. Server/Client split: default to Server Components; add `'use client'` only for hooks/browser APIs/event handlers.
6. ESLint: do not add disable comments for `@typescript-eslint/no-explicit-any`; keep lint clean.

## Interactive Tools (`app/(site)/`)

Pattern: `page.tsx` (Server Component) + `*Client.tsx` (Client Component with `'use client'`).

Existing tool directories:
- `banka-secim/`
- `sigorta-secim/`
- `vatandaslik-testi/`
- `maas-hesaplama/`
- `vize-secim/`
- `para-transferi/`
- `stepstone-karsilastirma/`

Tool page structure (shared shell in `components/tools/`):
1. `ToolHero`: eyebrow, `<h1>` (tool title), intro, stats; on the right a card with the always-visible "Nasıl çalışır?" numbered steps
2. `ToolPanel` (band panel) holding `ToolProgress` ("Soru X / Y") and `ToolQuestionCard` (`data-pw="tool-question-card"`) with `ToolOption` buttons, or the calculator form (`components/calc/*` fields)
3. Results in featured cards (`Card variant="featured"`) with hairline metric grids
4. `ToolInfoBand` (dark band: "Bu araç neden var?" / "Bu araç kim için?"), then sources/related tools, `ToolFaq` (accordion), legal note
Config-driven tools render all of this through `ToolPageScaffold` + `ToolExperience`. Every tool is listed once in `lib/tools/registry.ts` (sitemap, gated routes, `llms.txt` and `/ai/*.json` derive from it; `access` is `login` or `after-3`). Calculators (`access: 'login'`: maaş, StepStone, vatandaşlık testi, para transferi) are gated on the server: `ToolPageScaffold` / `ToolAccessGate` show `ToolIntroPanel` with a `/giris?next=<path>` CTA to anonymous visitors. Questionnaires (`access: 'after-3'`) are static pages that open the first 3 questions to everyone, then show the inline login gate (`components/tools/questionnaire-gate.tsx`, `lib/tools/gate.ts`); answers stay in sessionStorage. Tatil planners are public. Keep `data-pw` hooks and the texts e2e specs select on.

## DevUser Dashboard (`app/(devuser)/devuser/`)

- Use `DevUserShell` with `frameVariant` prop (`default`, `compact`, `wide`)
- Typical page pattern: server `page.tsx` imports client `*Client.tsx`
- Pages include: `cvopt`, `dev`, `devuserprofile`, `discussion`, `du`, `founder`, `founder-survey`, `gelismeler`, `list`, `news`, `profile-edit`, `promote`, `reset-password`, `summary`, `survey`
- Removed pages (`ubt`, `dad`, `devuseradmin`, `disad`, `devuser`, `devuserlist`, `e1`, `e1a`, `e2`, `e2a`, `tavla`, `typing`, `vct`) 308 in one hop via `lib/seo/devuser-legacy-redirects.ts`; do not recreate them

## Admin Panel (`app/admin/`)

- Light theme, same tokens as the public site (no `google-*`, `bg-black`, glass or gradients)
- `layout.tsx`: sets `robots: { index: false, follow: false }`, sets `body[data-admin]` before first paint, wraps pages in `AdminLayoutShell` (sidebar, accessible mobile drawer)
- `page.tsx`: renders `AdminHomeClient` (password login via `AuthSplitLayout`, then the dashboard)
- Sidebar items come from `constants/adminNav.tsx`; each section is `app/admin/<section>/`
- Shared admin components: `components/admin/ui/` (see its README); build admin pages from these
- Software Hub sections live in `components/admin/softwareHub/`
- Bottom actions should use `Link`, not `<a>`

Admin auth (`lib/admin/adminAuth.ts`, `lib/admin/session.ts`):
- Login: `POST /api/admin/session` checks the password (simple mode `ADMIN_PANEL_PASSWORD`, DB mode `admin_api_keys` with PBKDF2) and sets the signed HttpOnly `a101_admin` cookie (SameSite=Strict, 8 h; key `ADMIN_SESSION_SECRET`, else derived from the service key). `GET` reports the session, `DELETE` logs out. No password in sessionStorage, no `x-admin-key` header
- `CORNER_ADMIN_PASSWORD` also logs in at `/admin` with the `corner` scope (blog section only); blog authors use their own `a101_author` cookie (`/api/corner-author-verify`)
- Login rate limit per IP (right-most `X-Forwarded-For`): 12 attempts / 15 min, then 30 min block, plus a global cap of 50 failures / 15 min; counters in `admin_auth_attempts` with an in-memory fallback (`lib/admin/loginLimiters.ts`)
- Admin API routes wrap their handlers in `withAdmin` / `withCornerAdmin` (`lib/admin/withAuth.ts`): session check, same-origin check for writes (`lib/admin/sameOrigin.ts`), and an `admin_audit_log` row after every successful write (`lib/admin/audit.ts`)
- Admin client code calls APIs through `adminFetch` (`lib/admin/adminFetch.ts`): expired sessions go back to login, Retry-After and errors become Turkish messages
- Writes use the service client (`NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`); raw DB errors never reach the client
- Every admin API route is covered by `e2e/smoke/admin-guards.spec.ts`, which discovers them from `app/api`; login/session endpoints are listed there as public by design

## Security Helpers

- Public write endpoints call `enforceRateLimit(headers, PUBLIC_WRITE_LIMITS.<name>)` from `lib/security/rate-limit.ts` (DB RPC `rate_limit_hit`, in-memory fallback) and return errors through `publicErrorResponse()` (`lib/api/public-error.ts`): log the real error, send a generic Turkish message
- Client IP and IP hashing: `lib/security/client-ip.ts` (right-most `X-Forwarded-For`, keyed hash with `IP_HASH_SALT`); never store raw IPs
- Founder survey links carry an HMAC token (`lib/security/founder-token.ts`, key `FOUNDER_VOTE_SECRET` or the service key)
- DevUser rows pass through `stripPrivateColumns()` (`lib/devuser/private-columns.ts`) before leaving the server
- CSP is enforced in `next.config.ts`; violations are reported to `/api/csp-report` (server log `[csp-violation]`). Add a new third-party origin to the matching directive before using it. `'unsafe-inline'` stays in `script-src` because nonces would disable ISR
- Analytics never load on `/admin`, `/devuser/*`, `/kose-panel/*` and `/kose-giris/*` (`lib/analytics/private-paths.ts`)
- Migrations: check `supabase/MIGRATIONS_STATUS.md` before running anything; live DB writes are dry-run first (BEGIN…ROLLBACK), then committed with `set local lock_timeout = '10s'` and recorded in `supabase_migrations.schema_migrations`

## Supabase Clients

Use the correct client for each runtime:

- Browser: `createClient` from `@/lib/supabase/client`
- Server: `createClient` from `@/lib/supabase/server` (async)
- DevUser: `getDevUserClient` from `@/lib/supabase/devuser` (async)

## Component Organization

```text
components/
|- site/        # Public page blocks (Corteqs layout): SplitHero, PageHead, SectionHeader,
|               # IntentStrip, ServiceGrid/Tile, MediaCard, PhotoCard/Tile, ColorTile,
|               # Accordion, StepList, StatRow, DarkBand, CtaRow, FilterPanel, Chip, ArrowLink, tones
|- ui/          # Button (href/external/arrow), Card, Container (1280px), Section (tone)
|- tools/       # Tool shell: ToolHero, ToolPanel, ToolProgress, ToolQuestionCard, ToolOption, ToolInfoBand, ToolFaq
|- calc/        # Form controls for calculator tools
|- home/        # Home page sections
|- news/        # News/article components (ArticleShell, cards, filters)
|- layout/      # Header, HeaderDrawer, Footer, Breadcrumb, LegalPage
|- devuser/     # DevUserShell, DevUserCanvas
|- holiday/     # Holiday calculator
`- seo/         # JsonLd structured data
```

Build public pages from `components/site/*` blocks; do not add one-off hero/section components.

Header behavior (`components/layout/Header.tsx`):
- Uses `public/almanya101header.png` as logo (transparent, works on the light page)
- Desktop: primary links from `HEADER_PRIMARY_LINKS` in `constants/navigation.ts`, WhatsApp, Giriş yap / Çıkış, "Üye Ol" button
- Mobile: "Menü" opens `HeaderDrawer` (categories from `constants/navigation.ts`; Escape, focus trap, scroll lock)
- Categories: Tools / Community / Content / Contact
- Header/Footer hide when `body[data-admin]` (admin) or `body[data-devuser]` (devuser) is set
- Admin pages set `document.body.setAttribute('data-admin', 'true')`; devuser pages set `data-devuser`

## Styling and Layout Conventions

Public site: light theme, firmascope colours, Corteqs layout. Tokens live in `constants/design-tokens.ts` (Tailwind reads them; `tests/design-tokens.test.ts` guards WCAG AA contrast).

- Surfaces: `bg-page` (default), `bg-white` cards, `bg-band` full-bleed bands, `bg-ink` (one dark band per page max)
- Text: `text-ink`, `text-muted`; hairlines `border-line`
- `brand-*` (cyan) is the only interactive colour: CTAs `bg-brand-700`, links `text-brand-700`, headline accent `text-brand-600`
- `alm-*` category colours are for icons, tints and markers only; use `TONE_STYLES` from `components/site/tones.ts` (text uses the `*-ink` tones)
- Radius: `rounded-tile` 6px, `rounded-card` 12px, `rounded-btn` 10px; `shadow-float` only on featured cards
- Layout: `Container` (max 1280px, 36px side padding), sections `py-16`
- One font: Plus Jakarta Sans (`font-sans`), headings `font-extrabold` with tight tracking
- No `bg-black`, glass, glow, gradients or `google-*` colours in public pages; emoji and em-dash not in page text

Legacy Google palette tokens (admin and devuser only; do not use in public pages):
- `google-blue` / `bg-google-blue` / `text-google-blue` = `#4285F4`
- `google-red` / `bg-google-red` / `text-google-red` = `#EA4335`
- `google-yellow` / `bg-google-yellow` / `text-google-yellow` = `#FBBC05`
- `google-green` / `bg-google-green` / `text-google-green` = `#34A853`
- `google-orange` / `bg-google-orange` / `text-google-orange` = `#FF9500`

## SEO Usage

```typescript
import { createMetadata, createArticleMetadata } from '@/lib/seo/metadata';

export const metadata = createMetadata({ title: '...', description: '...' });
// or
export const metadata = createArticleMetadata({ ... });
```

## Environment Variables

Do not commit real env values. `.env*` files are ignored.

Key variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (admin APIs)
- `ADMIN_PANEL_PASSWORD`
- `IP_HASH_SALT`
- `ADMIN_SESSION_SECRET` (optional; signs the admin session cookie)
- `FOUNDER_VOTE_SECRET` (optional; signs founder survey links)
- `NEXT_PUBLIC_SITE_URL` (default: `https://almanya101.de`)
- `NEXT_PUBLIC_SITE_NAME` (default: `almanya101`)

## Path Aliases (`tsconfig.json`)

- `@/components/*` -> `./components/*`
- `@/lib/*` -> `./lib/*`
- `@/hooks/*` -> `./hooks/*`
- `@/types/*` -> `./types/*`
- `@/constants/*` -> `./constants/*`

## Important Files

- `tailwind.config.ts`
- `next.config.ts`
- `tsconfig.json`
- `constants/navigation.ts`
- `app/layout.tsx`
- `app/(devuser)/layout.tsx`
- `app/admin/page.tsx`
- `lib/admin/adminAuth.ts`
- `lib/utils/cn.ts`
- `lib/seo/metadata.ts`
- `lib/salary/`
- `lib/rehber/`
- `lib/utils/holiday-calculator.ts`
- `public/almanya101.png`

## Known Pitfalls

- Devuser route appears duplicated in code path, but URL is always `/devuser/<page>`
- Admin UI can render incorrectly if `body[data-admin]` is not set (devuser: `body[data-devuser]`)
- Docker build can fail on ESLint issues; always run `npm run lint`
- Missing `SUPABASE_SERVICE_ROLE_KEY` breaks admin service mode
- Wrong service key causes "Invalid API key" errors
- Internal `<a href>` usage can fail lint/build; use `Link`
