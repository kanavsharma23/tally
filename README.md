# FormFlow

A Notion-style form builder whose real product is an **AI response analyst** —
send a form, get back a structured analyst report instead of a spreadsheet you
read yourself. See [`CLAUDE.md`](./CLAUDE.md) for the full build spec.

> **Status: Phase 0 (Scaffold).** Next.js 16 (App Router) · TypeScript ·
> Tailwind CSS v4 · shadcn/ui (restyled) · Supabase · design tokens wired
> (light + dark).

## Getting started

```bash
npm install
# copy .env.local.example -> .env.local, then fill in values
npm run dev   # http://localhost:3000
```

Scripts:

- `npm run dev` — dev server (Turbopack)
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — ESLint

## Environment

Copy `.env.local.example` to `.env.local` and fill it in. Every variable is
documented in `CLAUDE.md` §10. `.env*` is gitignored (the example is not).

## Design system

All UI follows the `design-system` skill — _"Quiet Editorial Precision"_:
Fraunces (display) / Hanken Grotesk (UI) / JetBrains Mono (data), a single
emerald accent, generous whitespace, and light + dark mode driven by CSS
variables in `app/globals.css` mapped into the Tailwind v4 theme. Toggle the
theme with the button in the top bar.

## Supabase connectivity check — `GET /api/ping`

Writes one row to a temporary `ping` table and reads it back, confirming the DB
is reachable end to end. Returns `{ "configured": false }` until the Supabase
env vars are present, so it never blocks the build.

1. Set `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.
2. Create the table once in the Supabase SQL editor:

   ```sql
   create table if not exists public.ping (
     id uuid primary key default gen_random_uuid(),
     note text,
     created_at timestamptz not null default now()
   );
   ```

3. Restart the dev server and open <http://localhost:3000/api/ping> — you
   should see `{ "ok": true, "inserted": { ... }, "recent": [ ... ] }`.

## Structure (target — see `CLAUDE.md` §8)

```
app/
  (marketing)/page.tsx     landing
  api/ping/route.ts        Supabase connectivity check
  layout.tsx               fonts + theme provider
  globals.css              design tokens + Tailwind theme
components/
  ui/button.tsx            shadcn primitive (restyled)
  theme-provider.tsx       next-themes wrapper
  theme-toggle.tsx         light/dark toggle
lib/supabase/
  client.ts                browser client
  server.ts                server client (async cookies)
```
