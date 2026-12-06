# Security operations

## Authentication

Email/password authentication uses Better Auth. Email verification is required. A real email verification provider must be configured before production registration can be operational.

Customer suspension is enforced in the shared server-session helper. Server components and server actions must still validate the session and ownership; hiding navigation is not authorization.

## Authorization

Protected routes use the server-side RBAC helper. Permissions are assigned through roles and the `user_roles` and `role_permissions` tables.

The proxy performs optimistic cookie checks. Pages and actions perform real session and permission checks.

## Financial records

Quotation totals and payment records use integer minor units plus currency codes. Browser values are not used as totals.

Payment confirmation must come from a verified provider callback or a separately designed reconciliation workflow. The current browser-facing payment form does not accept a confirmed status.

## Files

Product images and purchase invoices are stored through a private Workers KV binding. Upload handlers validate MIME type and size server-side.

Do not expose storage keys or file contents to the frontend without server-side authorization.

## Security findings resolved

The Phase 6 security pass resolved:

- Email verification activation
- Suspended customer session enforcement
- Customer-visible shipment event filtering
- Quotation expiration validation
- Browser-controlled payment confirmation removal
- Purchase item and order binding validation
