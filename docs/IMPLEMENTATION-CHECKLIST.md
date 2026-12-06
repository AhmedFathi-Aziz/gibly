# Phase 1 implementation checklist

- [x] Inspect workspace
- [x] Initialize Next.js with App Router
- [x] Configure strict TypeScript
- [x] Configure Tailwind CSS
- [x] Initialize shadcn/ui
- [x] Configure OpenNext for Cloudflare
- [x] Configure Wrangler
- [x] Configure D1 bindings
- [x] Configure Drizzle ORM entry points
- [x] Prepare private asset R2 bindings
- [x] Prepare environment examples
- [x] Add a basic international commerce homepage shell
- [x] Document architecture and deployment
- [ ] Create real Cloudflare D1 database IDs
- [ ] Create real private asset R2 buckets
- [ ] Configure production secrets
- [ ] Run an authenticated Cloudflare preview or deployment

## Phase 2 checklist

- [x] Create normalized Better Auth tables
- [x] Create customer profile and address tables
- [x] Create roles and permissions tables
- [x] Create audit log table
- [x] Add countries and currencies
- [x] Generate the initial Drizzle migration
- [x] Add seed data for roles, permissions, countries, and currencies
- [x] Add Better Auth email/password configuration
- [x] Add sign-up and sign-in pages
- [x] Add server-validated account page
- [x] Add server-validated profile and address actions
- [ ] Configure a real BETTER_AUTH_SECRET
- [ ] Apply migrations and seed data to development and production D1

## Phase 3 checklist

- [x] Add product request, requested product, and image tables
- [x] Add quotation and revision tables
- [x] Add order, payment, shipment, and tracking tables
- [x] Add request and order status event tables
- [x] Add private R2 product image upload handling
- [x] Add multiple-product request form
- [x] Add customer request history and request detail
- [x] Add quotation list and server-authorized decision actions
- [x] Add order list and customer-safe tracking timeline
- [ ] Create sample data only through authorized Phase 4 administration

## Phase 4 checklist

- [x] Add server-side admin role and permission checks
- [x] Add admin overview dashboard
- [x] Add request list, assignment, status, and internal notes
- [x] Add quotation creation, revision, and send actions
- [x] Add order status, purchasing, shipment, and payment management
- [x] Add private purchase invoice document storage
- [x] Add customer status management
- [x] Add employee role assignment
- [x] Add currency-aware financial overview
- [ ] Configure production admin accounts
- [ ] Apply Phase 4 migrations and seeds remotely

## Phase 5 checklist

- [x] Add typed payment adapter boundary
- [x] Add manual shipping adapter boundary
- [x] Add mock email adapter
- [x] Add mock WhatsApp adapter
- [x] Add unconfigured exchange-rate adapter
- [x] Add integration status endpoint
- [x] Document environment variables and no-secret status output
- [ ] Configure an authorized real payment provider
- [ ] Configure an authorized real shipping provider
- [ ] Configure email and WhatsApp providers
- [ ] Configure an exchange-rate provider
- [ ] Add Cloudflare Queue and Cron jobs when workloads require them

## Phase 6 checklist

- [x] Resolve the reported high and medium security findings
- [x] Add focused Vitest unit tests
- [x] Run lint and production build checks
- [x] Document testing and security operations
- [x] Document production deployment, monitoring, backup, and rollback
- [ ] Run end-to-end authentication and customer journey tests
- [ ] Connect real monitoring and alerting
- [ ] Connect real backup and restore procedures
- [ ] Deploy and verify a production Cloudflare Worker
