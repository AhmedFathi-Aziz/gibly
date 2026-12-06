import { MockEmailProvider } from "./email";
import { UnconfiguredExchangeRateProvider } from "./exchange";
import { UnconfiguredPaymentProvider } from "./payments";
import { ManualShippingProvider } from "./shipping";
import { MockWhatsAppProvider } from "./whatsapp";

export function getIntegrationAdapters() {
  return {
    payment: new UnconfiguredPaymentProvider(),
    shipping: new ManualShippingProvider(),
    email: new MockEmailProvider(),
    whatsapp: new MockWhatsAppProvider(),
    exchangeRate: new UnconfiguredExchangeRateProvider(),
  };
}
