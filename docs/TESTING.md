# Testing

## Automated checks

Run the focused unit suite:

```powershell
npm test
```

Run lint and production build checks:

```powershell
npm run lint
npm run build
```

## D1 migration checks

Apply migrations to the local database:

```powershell
npm run db:migrate:local
npm run db:seed:local
```

Remote migrations must be approved separately and applied only to the intended development or production database.

## Customer journey checklist

- A customer registers and has the verification flow activated.
- A suspended customer cannot access customer actions.
- A customer submits one or multiple products.
- A customer only sees owned requests, quotations, and orders.
- Expired quotations cannot be accepted.
- Shipment events marked internal-only never appear on customer pages.
- An accepted quotation creates one order and records status changes.

## Administration checklist

- A user without a required permission is redirected away from `/admin`.
- A super administrator can access administrative functionality.
- Internal request notes are never returned in customer APIs or pages.
- A purchase item is validated against the supplied order.
- Payment confirmation is not accepted from the browser as proof of payment.
