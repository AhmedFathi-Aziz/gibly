# Production operations

## Required Cloudflare resources

Before deployment:

1. Create or verify the production D1 database.
2. Create or verify the production private asset KV namespace.
3. Verify that the production `database_id` in `wrangler.jsonc` matches this database.
4. Replace the production `BETTER_AUTH_URL`.
5. Set `BETTER_AUTH_SECRET` as a Cloudflare secret.
6. Configure production integration environment variables.
7. Configure DNS and SSL/TLS.

## Secrets

Set secrets through Wrangler or the Cloudflare dashboard:

```powershell
npx wrangler secret put BETTER_AUTH_SECRET --env production
```

Never commit `.dev.vars`, API credentials, provider tokens, or private keys.

## Migration procedure

Back up D1 before applying migrations.

```powershell
npm run db:migrate:production
npm run db:seed:production
```

Seed scripts are idempotent and must not contain passwords or real account credentials.

## Deployment

```powershell
npm run build
npm run deploy
```

Only record deployment success after the command completes and the production URL is checked.

## Monitoring

Enable Cloudflare Workers logs and alert on:

- Worker errors
- Authentication failures
- D1 query failures
- KV upload failures or quota exhaustion
- Unexpected payment status changes
- Quotation expiration and status anomalies

No real provider success is claimed until the provider and webhook or verification response is authenticated.

## Backup and recovery

- Use D1 Time Travel or a documented export schedule before destructive migrations.
- Record migration versions and source commits.
- Export and back up private KV values according to the approved retention and restore policy.
- Retain audit logs in D1 or a future immutable audit store.

## Rollback

1. Stop the deployment pipeline.
2. Roll back to the last verified Worker version.
3. Restore the database only to an approved point before a failed migration.
4. Do not roll back data without verifying KV and audit consistency.
