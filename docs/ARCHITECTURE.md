# Gibly architecture

## Initial architecture

Gibly uses a modular monolith:

- Presentation: Next.js App Router, React Server Components, and reusable UI components
- Application: server actions and route handlers
- Business logic: independent modules for requests, quotations, orders, payments, shipping, customers, and administration
- Data access: Drizzle ORM with D1
- Infrastructure: Cloudflare Workers, D1, KV, Queues, and Cron Triggers
- External integrations: adapters for payments, shipping, email, WhatsApp, currency exchange, and storage

The application is currently at the Phase 1 foundation boundary. Business modules and sensitive workflows belong in later phases.

## Suggested folder structure

```text
app/                    Presentation routes and layouts
components/ui/          shadcn/ui primitives
lib/
  db/                   Drizzle client and schema
  cloudflare/           Workers bindings and environment access
modules/                Future independent business modules
migrations/             Versioned D1 migrations
docs/                   Architecture and operations documentation
public/                 Public static assets
```

## Data and money

D1 is SQLite-based. Monetary values must use integer minor units or decimal strings plus an explicit ISO currency code. JavaScript floating-point arithmetic must not be used for financial calculations.

The Drizzle schema is intentionally database-neutral where practical so business logic is not coupled to D1-specific APIs.

## Cloudflare bindings

- `DB`: Cloudflare D1
- `GIBLY_ASSETS`: private Workers KV application assets
- `ASSETS`: static application assets
- `WORKER_SELF_REFERENCE`: OpenNext service reference

OpenNext uses a non-persistent incremental cache, so deployment does not need
to provision an R2 cache bucket. Private uploads use Workers KV temporarily;
KV is eventually consistent and has free-tier storage and write limits.

## Security boundaries

Authentication, authorization, validation, file access, and financial calculations remain server-side. The initial UI shell contains no customer data or claims of real integration.

## Phase 2 auth and account boundaries

- Better Auth owns email/password authentication and server-side session handling.
- The Drizzle schema is stored in D1 with separate core auth tables.
- Customer roles are assigned server-side after sign-up.
- Customer profile and address management remains server validated.
- Account routes are protected by an optimistic proxy cookie check and server-side session validation.
- Audit logs record profile and address changes.

## Phase 3 customer boundaries

- Product requests belong to a customer and are owned by that customer at query and action boundaries.
- Requested product files are written to private KV keys and referenced by D1 records.
- Quotation totals are stored as integer minor units with an explicit currency code.
- Customers cannot provide product prices or totals through the request or quotation actions.
- Quotation acceptance creates an order and records the status transition server-side.
- Shipment events are filtered to customer-visible tracking information on customer pages.
