# Alyson SMS Platform

Unified hub for all Alyson SMS products — one login, shared branding, and integrated compliance across five applications.

Domain Management (brands, corporate identities, portfolio) lives in a **separate project** — see `domain-management-ai` in the parent folder.

## Products

| Product | Route | Source repo |
|---------|-------|-------------|
| SMS Analyst | `/apps/analyst` | alyson-smart-sms-analyst |
| SMS Autopilot | `/apps/autopilot` | alyson-ai-sms-autopilot |
| Compliance Agent | `/apps/compliance` | alyson-compliance-agent |
| Creative | `/apps/creative` | creativecompliance-dashboard |
| Capacity Planner | `/apps/capacity` | alyson-sms-capacity-planner |

## Authentication

Set `VITE_AUTH_BYPASS=true` in `.env` to skip login while Supabase is not configured. When you are ready for real auth:

1. Create a free project at [supabase.com](https://supabase.com/dashboard)
2. **Settings → API** — copy **Project URL** and **anon public** key
3. Add to `.env` (and later to Vercel env vars):

   ```
   VITE_AUTH_BYPASS=false
   SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   SUPABASE_PUBLISHABLE_KEY=eyJ...   # anon key
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=eyJ...   # same anon key
   ```

4. **Authentication → Providers** — enable Email (and any OAuth you want)
5. **Authentication → URL configuration** — set Site URL to your production domain (e.g. `https://your-app.vercel.app`)

`SUPABASE_SERVICE_ROLE_KEY` is only for server-side admin tasks (seeding, Autopilot); never expose it to the browser.

## Environment variables

Copy `.env.example` to `.env` and fill in values. **Never commit `.env`.**

| Variable | Used by |
|----------|---------|
| `PALISADE_API_KEY` / `BLACKLIST_ALLIANCE_API_KEY` | SMS Autopilot (add when ready) |
| `LOVABLE_API_KEY` | Creative rewrite, Capacity reports (optional) |

## Getting started

```bash
npm install
cp .env.example .env   # then edit .env with your keys
npm run dev:all        # Web :8080 + Analyst API :3001
```

Open [http://localhost:8080](http://localhost:8080). With `VITE_AUTH_BYPASS=true`, use **Continue without signing in** on the login page.

## Deploying to Vercel (next steps)

This app is **TanStack Start** (not Next.js). The web UI and server functions deploy as one app; the separate **Analyst Hono API** (`server/index.ts` on port 3001) only runs locally unless you host it elsewhere.

### 1. Push latest code to GitHub

Repo: [atif-ali-cintara/alyson-sms-platform](https://github.com/atif-ali-cintara/alyson-sms-platform)

### 2. Create Supabase (if not done)

One Supabase project can back auth for the whole platform. Complete the auth steps above before turning off `VITE_AUTH_BYPASS`.

### 3. Import into Vercel

1. [vercel.com/new](https://vercel.com/new) → Import `atif-ali-cintara/alyson-sms-platform`
2. Framework: **Other** (or Vite if offered)
3. Build command: `npm run build`
4. Output directory: leave default (TanStack Start sets this via the Lovable/Vite config)

### 4. Add environment variables in Vercel

**Project → Settings → Environment Variables** — add the same keys as `.env` (Production + Preview):

- `VITE_AUTH_BYPASS` — `false` when Supabase is ready
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `PALISADE_API_KEY`, `BLACKLIST_ALLIANCE_API_KEY` (when ready)
- `LOVABLE_API_KEY` (optional — Creative rewrite, Capacity reports)

Redeploy after adding variables.

### 5. Analyst API on production

Locally, `/api` proxies to the Hono server on 3001. On Vercel that process does not run automatically. Options:

- **Short term:** Use Supabase/SQLite-backed features only; Analyst API-heavy flows stay local until you add a host (Railway, Render, Fly.io) for `server/index.ts`
- **Long term:** Move Hono routes into TanStack server functions or a dedicated API service

### Alternative: Cloudflare (already configured)

The repo includes `wrangler.jsonc` and `@cloudflare/vite-plugin`. Cloudflare Workers/Pages is the native deploy target for this Lovable TanStack stack (`npx wrangler deploy` after `npm run build`). Use this if Vercel SSR needs extra adapter work.

## Architecture

- **Platform shell** — shared top bar, product switcher, auth, and Alyson branding
- **Product modules** — each app lives under `src/products/{id}/` with routes at `/apps/{id}/`
- **Shared compliance** — TCPA/CTIA engine at `src/lib/compliance/engine.ts`; entity readiness data at `src/lib/compliance/entity-data.ts`
- **Shared UI** — shadcn components in `src/components/ui/`

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Web app only |
| `npm run dev:api` | Analyst Hono API |
| `npm run dev:all` | Both concurrently |
| `npm run build` | Production build |
