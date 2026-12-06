# Phase 1 compatibility notes

Verified package versions:

- Next.js: 16.5.0
- React: 19.3.1
- React DOM: 19.3.1
- OpenNext Cloudflare: 1.20.20
- Wrangler: 4.171.0
- Drizzle ORM: 0.45.4
- Drizzle Kit: 0.31.11
- Zod: 4.6.7
- Tailwind CSS: 4.3.3
- TypeScript: 5
- Better Auth: 1.7.29
- Better Auth Drizzle Adapter: 1.7.29

Official references:

- OpenNext Cloudflare get started: https://opennext.js.org/cloudflare/get-started
- Cloudflare Next.js guidance: https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
- Cloudflare D1: https://developers.cloudflare.com/d1/get-started/
- Cloudflare Workers KV: https://developers.cloudflare.com/kv/

## Compatibility decisions

- OpenNext remains the selected Next.js adapter because it is the explicit project requirement.
- Cloudflare documentation also offers the vinext beta adapter, but it was not used for this foundation.
- Workers use `nodejs_compat` and a compatibility date of 2026-12-05.
- D1 is accessed through bindings and Drizzle rather than unsupported PostgreSQL APIs.
- Workers KV is used only through Workers bindings for temporary private file storage.
- Next.js Cache Components and partial prefetching are disabled because the current OpenNext/Workers runtime can hang while rendering with them. Re-enable only after workerd support is released and runtime-tested: https://github.com/opennextjs/opennextjs-cloudflare/pull/1318
- Standard Node.js APIs that are not supported in Workers must be avoided in server code.
