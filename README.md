# Alyson SMS Platform

Unified hub for all Alyson SMS products — one login, shared branding, and integrated compliance across six applications.

## Products

| Product | Route | Source repo |
|---------|-------|-------------|
| SMS Analyst | `/apps/analyst` | alyson-smart-sms-analyst |
| SMS Autopilot | `/apps/autopilot` | alyson-ai-sms-autopilot |
| Compliance Agent | `/apps/compliance` | alyson-compliance-agent |
| Creative Compliance | `/apps/creative` | creativecompliance-dashboard |
| Capacity Planner | `/apps/capacity` | alyson-sms-capacity-planner |
| Domain Hunter | `/apps/domains` | domain-management-ai |

## Authentication

The platform uses **Supabase Auth** when `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are set in `.env`. Without those variables it falls back to a local demo session for development.

Copy `.env.example` to `.env` and add your Supabase project credentials from the [Supabase dashboard](https://supabase.com/dashboard).

## Getting started

```bash
npm install
cp .env.example .env
npm run dev:all   # Web + Analyst API
```

Open [http://localhost:8080](http://localhost:8080) — sign up or sign in to access the product hub.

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
