# Deployment

## Prerequisites

- A Cloudflare account with Workers, D1, and Workers KV available
- Cloudflare authentication through `npx wrangler login`
- Separate development and production D1 databases and private asset KV namespaces

## Configure Cloudflare

1. Copy `.env.example` and `.dev.vars.example` when needed.
2. Create development and production D1 databases if they do not already exist, and record their IDs:

```powershell
npx wrangler d1 create gibly-development
npx wrangler d1 create gibly-production
```

3. Create separate KV namespaces and record their IDs:

```powershell
npx wrangler kv namespace create gibly-development-assets
npx wrangler kv namespace create gibly-production-assets
```

4. Ensure the D1 and KV IDs in `wrangler.jsonc` match your account. Use development IDs for the top-level and `env.development` bindings, and production IDs for `env.production`.
5. Never commit API tokens or account secrets.
6. Generate Worker types:

```powershell
npm run cf-typegen
```

## Initialize D1

Apply migrations before deploying, then seed the built-in roles and reference
data. The seed script is idempotent and should be run once per database:

```powershell
npm run db:migrate:dev
npm run db:seed:dev

npm run db:migrate:production
npm run db:seed:production
```

Registration requires the seeded `customer` role. Deploying migrations without
the seed data causes account creation to fail when the role is assigned.

## Authentication configuration

Set `BETTER_AUTH_URL` to the public origin of the Worker being deployed. The
top-level `gibly` Worker is configured for
`https://gibly.ahmedfathi-wf.workers.dev`; update it if the public domain
changes. Configure the signing secret as a Worker secret, not in `wrangler.jsonc`
or a committed file:

```powershell
npx wrangler secret put BETTER_AUTH_SECRET --env=""
```

For the named development or production Workers, use `--env development` or
`--env production` respectively. The secret must contain at least 32
characters.

OpenNext's incremental cache is configured as non-persistent, so deploy does
not attempt to provision an R2 cache bucket. Private uploads use Workers KV
instead. The free plan includes 1 GB of storage and 1,000 writes per day; KV
can take up to 60 seconds to become globally consistent.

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
- Restore KV data only from an approved backup or export.
