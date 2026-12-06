# External integrations

Phase 5 defines adapter boundaries only. It does not claim that a real external provider is connected.

## Adapter status

- Payment: unconfigured
- Shipping: manual
- Email: mock
- WhatsApp: mock
- Exchange rate: unconfigured

The status endpoint is available at `/api/integrations/status`. It reports names and booleans only and never exposes provider secrets.

## Payment providers

Implement a provider behind `lib/integrations/payments.ts`. A real provider must:

- Create server-side payment intents
- Verify provider signatures
- Record provider references
- Confirm amounts and currency server-side
- Never mark payment confirmed from a browser request

## Shipping providers

Manual shipment management is the initial implementation. Future provider adapters must isolate API credentials and return tracking updates only after verified provider responses.

## Email and WhatsApp

The current mock implementations explicitly return `sent: false`. Real providers require separate secrets and an adapter implementation.

## Exchange rates

No exchange rate is invented in Phase 5. A future provider must return a versioned, timestamped snapshot before it can be used in a quotation.

## Queues and Cron

Cloudflare Queues and Cron Triggers are not enabled in this phase. Introduce bindings only when notification, exchange-rate, or quotation-expiration jobs have a concrete implementation.
