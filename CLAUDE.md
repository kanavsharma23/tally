# CLAUDE.md — FormFlow Build Spec

> Source of truth for Claude Code. Read fully before generating or editing code. Build ONE phase at a time. For any UI work, load and follow the `design-system` skill. When something here conflicts with a chat request, ask before deviating. Keep this file updated as decisions change.

---

## 1. What we are building

**FormFlow** — a Notion-style form builder whose real product is an **AI response analyst**.

- The `/` block builder is the *input* mechanism (table stakes).
- The value is the *output*: agents read every response and return **structured insight** — per-response extraction, aggregate themes, and chat-with-your-responses.

**Pitch:** "Send a form like Google Forms — get back a structured analyst report instead of a spreadsheet you read yourself."

**Priority order when trading off effort:** analysis engine quality > editor UX > visual polish > form-field breadth. But visual polish is still a first-class goal — see §6.

---

## 2. Locked tech stack (do not swap without asking)

| Concern | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Editor | TipTap (slash menu, custom question nodes) |
| Drag & drop | dnd-kit |
| Charts | Recharts |
| DB + Auth + Storage + vectors | Supabase (Postgres, Auth, Storage, pgvector) |
| Background jobs | Inngest (durable fns; no Redis to manage) |
| Cache + rate limit | Upstash Redis |
| AI | Vercel AI SDK + Anthropic provider |
| Validation | Zod (single source for types + runtime validation) |
| Deploy | Vercel |

---

## 3. Architecture — one rule above all

**The client never calls external services directly. Data flows one direction:**

```
Client → API (route handlers) → Postgres + Inngest events → Workers → External APIs
```

Form submission must return instantly. Slow/failure-prone work (LLM analysis, webhooks) runs in background jobs that retry independently. A failing Slack call must never break a submission.

**Production scaling shape (build toward this, not on day one):**
- Public forms are **cache-first** (CDN + Redis schema cache) — viral forms hit cache, not DB.
- Response POST goes through **rate limiting** before any work.
- Postgres sits behind a **connection pooler (PgBouncer)**; heavy analytics reads go to **read replicas**.
- Inngest processes the AI fan-out with a **concurrency cap** that respects Anthropic rate limits; aggregates are cached and regenerated on demand.
- Add replicas / aggressive caching / concurrency tuning only when a load test shows you need them.

---

## 4. Data model (jsonb keeps questions flexible — no migration per field)

- **users** — id, email, name, created_at (Supabase Auth)
- **forms** — id, owner_id→users, title, schema(jsonb), analysis_schema(jsonb), status(draft|published), created_at
- **form_versions** — id, form_id→forms, version(int), schema(jsonb)
- **responses** — id, form_id→forms, form_version(int), data(jsonb), created_at
- **insights** — id, response_id→responses (UNIQUE), extracted(jsonb), sentiment, themes(jsonb), model, created_at
- **aggregates** — id, form_id→forms, summary(jsonb), theme_counts(jsonb), generated_at
- **response_chunks** — id, response_id→responses, content, embedding(vector)
- **integrations** — id, form_id→forms, type(webhook|sheets|slack|email), config(jsonb)

**Form `schema` shape:**
```json
{
  "title": "Customer discovery",
  "blocks": [
    { "id": "blk_1", "type": "long_text", "label": "Biggest pain point?", "required": true,
      "analysis": { "extract": ["pain_point", "severity", "segment"] } },
    { "id": "blk_2", "type": "single_choice", "label": "Feeling on price?",
      "options": ["Too cheap", "Fair", "Too expensive"], "required": true }
  ]
}
```
Block `type`s: `short_text`, `long_text`, `single_choice`, `multi_choice`, `rating`, `number`, `date`, `email`, `file`.

---

## 5. The AI analysis engine (the differentiator)

Never use an LLM for what SQL can do (MCQ totals = `GROUP BY`).

- **A. Per-response structuring** — on `response.created`, structured-output LLM call per free-text answer returns the fields in that block's `analysis.extract` + sentiment → store in `insights`. **Idempotent**: upsert on `response_id`.
- **B. Aggregate analysis** — on demand: ranked themes + counts, sentiment distribution, notable quotes, outliers, suggested follow-ups, and **cross-segmentation** (MCQ × text). Cache in `aggregates`.
- **C. Chat with responses (RAG)** — embed answers into `response_chunks`; retrieve nearest via pgvector; answer grounded only in retrieved responses, with citations; stream the answer.

Cost/latency: always background, never in the request path. Cheaper model for extraction, stronger model for aggregate reasoning. Concurrency-cap LLM calls in workers.

---

## 6. Design direction (UI is a first-class deliverable)

**For ALL UI work, load the `design-system` skill and follow it.** Summary of intent:

- Aesthetic: **quiet editorial precision** — a premium analytics SaaS, not a generic dashboard. Warm-neutral canvas, near-black ink, ONE confident emerald accent, generous whitespace, refined typography, subtle motion.
- Type: **Fraunces** (display/serif headings + wordmark), **Hanken Grotesk** (UI/body), **JetBrains Mono** (data/numbers/code). Never Inter/Roboto/system defaults.
- Hard NO: purple-on-white gradients, emoji as icons (use Lucide), heavy borders, everything-centered layouts, generic AI-slop cards.
- Light + dark mode from day one via CSS variables / Tailwind tokens.
- Three surfaces, distinct feels: **Builder** (calm, focused, Notion-like), **Public form** (clean, fast, trustworthy, one question in focus), **Dashboard** (data-dense but legible, beautiful charts).

Use shadcn/ui as the component base, then restyle tokens to the design system — do not ship default shadcn look.

---

## 7. Build phases (don't start a phase until the prior acceptance passes)

0. **Scaffold** — Next.js+TS+Tailwind+shadcn, Supabase, design tokens wired, deploys to Vercel. *Done:* runs locally + on Vercel; can read/write a test row.
1. **Auth + Form CRUD** — sign in; create/list/open forms; store empty schema. *Done:* create a form, refresh, still there.
2. **Block editor (centerpiece)** — TipTap `/` slash menu, custom question nodes, dnd-kit reorder, debounced autosave. *Done:* build a multi-Q form by typing `/`, reorder, JSON persists. (Use `question-block` skill per type.)
3. **Public renderer + responses** — render published schema, validate, POST to ingestion, response table. *Done:* incognito user submits, owner sees the row.
4. **Async + per-response AI** — wire Inngest, emit `response.created`, extraction worker → insights, idempotent. *Done:* submit returns instantly; insight row appears in background. (Use `inngest-worker` skill.)
5. **Aggregate + dashboard** — MCQ via SQL; aggregate LLM call cached; Recharts. *Done:* form with ~10 responses shows ranked themes + charts.
6. **Chat with responses (RAG)** — pgvector embeddings + retrieval + streamed cited answers. *Done:* "what about pricing?" → grounded, cited answer.

Stretch: generate-form-from-prompt; webhook/Sheets/Slack integrations; realtime co-edit (Yjs).

---

## 8. Directory structure (target)

```
/app
  /(marketing)            landing
  /dashboard              auth: form list, analytics, chat
  /builder/[formId]       auth: block editor
  /f/[formId]             public renderer (no auth)
  /api/{forms,responses,analytics,chat,inngest}
/components/{editor,renderer,dashboard,ui}
/lib/{supabase,ai,schema,ratelimit}
/inngest                  event defs + worker functions
/types
.claude/skills/{design-system,question-block,inngest-worker}
```

---

## 9. Conventions

- TypeScript everywhere; define form schema with **Zod**, infer TS types, validate every API input with the same schemas.
- Secrets server-side only. AI/external calls live in route handlers or Inngest functions.
- Idempotent workers (key on stable IDs).
- Thin route handlers; logic in `/lib`.
- Postgres is the system of record; no `localStorage` for source-of-truth data.
- Wrap external calls in try/catch; let Inngest handle retries; never swallow errors.

---

## 10. Commands & env

```bash
npm run dev
npx inngest-cli dev        # run alongside dev
npm run build
npx supabase gen types typescript --linked > types/supabase.ts
```
`.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.

---

## 11. How Claude Code should work here

- Build one phase at a time; restate the acceptance criteria + files you'll touch before coding.
- For any UI, load the `design-system` skill first and match it.
- After each phase: summarize what changed, how to test manually, what to commit.
- Prefer the §2 libraries; suggest alternatives with a one-line reason and ask first.
- Ask focused questions on underspecified architecture instead of guessing.