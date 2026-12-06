# Deployment

## Prerequisites

- A Cloudflare account with Workers, D1, and R2 available
- Cloudflare authentication through `npx wrangler login`
- Separate development and production database and bucket resources

## Configure Cloudflare

1. Copy `.env.example` and `.dev.vars.example` when needed.
2. Create development and production D1 databases.
3. Create separate cache and asset R2 buckets.
4. Replace all `REPLACE_WITH_*_DATABASE_ID` values in `wrangler.jsonc`.
5. Never commit API tokens or account secrets.
6. Generate Worker types:

```powershell
npm run cf-typegen
```

## Local validation

```powershell
npm run lint
npm run build
npm run preview
```

`npm run preview` builds the OpenNext Worker and runs it locally. It does not deploy.

## Deploy

For Cloudflare Workers Builds, configure:

- Build command: `npm run build:cloudflare`
- Deploy command: `npx wrangler deploy`

`npm run build` only builds the Next.js app. The Cloudflare build command must
run OpenNext to generate `.open-next/worker.js` and its compiled config before
Wrangler deploys it.

Use only after Cloudflare resources and binding IDs are configured:

```powershell
npm run deploy
```

Deployment should be recorded only after the command exits successfully and the deployed Worker is verified.

## Rollback

- Keep each deployment and its source commit identifiable.
- Cloudflare supports versioned Worker deployments; promote or roll back a verified version from the dashboard or Wrangler.
- Back up D1 state before migrations.
- Restore R2 objects only from an approved backup or object version source.
