# Deployment

## Prerequisites

- A Cloudflare account with Workers, D1, and R2 available
- Cloudflare authentication through `npx wrangler login`
- Separate development and production D1 databases and private asset R2 buckets

## Configure Cloudflare

1. Copy `.env.example` and `.dev.vars.example` when needed.
2. Create development and production D1 databases if they do not already exist, and record their IDs:

```powershell
npx wrangler d1 create gibly-development
npx wrangler d1 create gibly-production
```

3. Enable R2 and create separate private asset buckets for development and production.
4. Ensure the D1 IDs in `wrangler.jsonc` match your account: use the development ID for the top-level and `env.development` bindings, and the production ID for `env.production`.
5. Never commit API tokens or account secrets.
6. Generate Worker types:

```powershell
npm run cf-typegen
```

OpenNext's incremental cache is configured as non-persistent, so deploy does
not attempt to provision an R2 cache bucket. R2 is still required for private
file uploads; those requests will not work until the asset buckets exist.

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
- Development deploy command: `npx wrangler deploy --env development`
- Production deploy command: `npx wrangler deploy --env production`

Choose the command matching the environment being deployed. Do not use an
unqualified `wrangler deploy` with both environments configured.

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
