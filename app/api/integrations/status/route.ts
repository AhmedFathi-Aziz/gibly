import { getCloudflareContext } from "@opennextjs/cloudflare";
import { connection } from "next/server";
import { getIntegrationAdapters } from "@/lib/integrations";

export async function GET() {
  await connection();
  const { env } = await getCloudflareContext({ async: true });
  const adapters = getIntegrationAdapters();
  const environment = env as CloudflareEnv & {
    PAYMENT_PROVIDER?: string;
    SHIPPING_PROVIDER?: string;
    EMAIL_PROVIDER?: string;
    WHATSAPP_PROVIDER?: string;
    EXCHANGE_RATE_PROVIDER?: string;
  };

  return Response.json({
    payment: {
      ...adapters.payment.health,
      configuredName: environment.PAYMENT_PROVIDER ?? "unconfigured",
    },
    shipping: {
      ...adapters.shipping.health,
      configuredName: environment.SHIPPING_PROVIDER ?? "manual",
    },
    email: {
      ...adapters.email.health,
      configuredName: environment.EMAIL_PROVIDER ?? "mock",
    },
    whatsapp: {
      ...adapters.whatsapp.health,
      configuredName: environment.WHATSAPP_PROVIDER ?? "mock",
    },
    exchangeRate: {
      ...adapters.exchangeRate.health,
      configuredName: environment.EXCHANGE_RATE_PROVIDER ?? "unconfigured",
    },
  });
}
