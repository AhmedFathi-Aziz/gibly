# Gibly

Gibly is an international personal shopping and cross-border product sourcing platform.

## Phase 1 status

The foundation is implemented:

- Next.js App Router with strict TypeScript
- Tailwind CSS and shadcn/ui
- OpenNext Cloudflare adapter
- Wrangler Workers configuration
- D1 binding and Drizzle configuration
- R2 bindings for cache and private assets
- RTL-ready international design direction
- Basic homepage shell

Phase 2 adds persisted authentication and account foundation:

- Normalized Better Auth tables for users, sessions, accounts, and verification
- Customer profiles and delivery addresses
- Roles, permissions, role assignments, and audit logging
- Configurable countries and currencies
- Seed roles, permissions, and initial Egypt/UAE configuration

Product requests, quotations, orders, payments, and shipments remain for later phases.

## Local development

Install dependencies:

```powershell
npm install
```

For normal Next.js development:

```powershell
npm run dev
```

For the Cloudflare Workers runtime preview:

```powershell
npm run preview
```

Copy the example environment files only where needed:

- `.env.example`
- `.dev.vars.example`

Never commit real secrets.

## Cloudflare setup

Create the development and production D1 databases, R2 buckets, and then replace the placeholders in `wrangler.jsonc`.

```powershell
npx wrangler d1 create gibly-development
npx wrangler d1 create gibly-production
npx wrangler r2 bucket create gibly-development-assets
npx wrangler r2 bucket create gibly-development-cache
npx wrangler r2 bucket create gibly-production-assets
npx wrangler r2 bucket create gibly-production-cache
npm run cf-typegen
```

Generate and apply migrations:

```powershell
npm run db:generate
npm run db:migrate:local
npm run db:migrate:dev
npm run db:migrate:production
```

See [Deployment](docs/DEPLOYMENT.md) and [Architecture](docs/ARCHITECTURE.md).

## Validation

```powershell
npm test
npm run lint
npm run build
npm run preview
```

See [Testing](docs/TESTING.md), [Security](docs/SECURITY.md), [Production operations](docs/PRODUCTION.md), and [External integrations](docs/INTEGRATIONS.md).
