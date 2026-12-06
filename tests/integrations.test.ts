import { describe, expect, it } from "vitest";
import { MockEmailProvider } from "../lib/integrations/email";
import { UnconfiguredPaymentProvider } from "../lib/integrations/payments";
import { MockWhatsAppProvider } from "../lib/integrations/whatsapp";

describe("integration defaults", () => {
  it("does not claim payment creation succeeded", async () => {
    const result = await new UnconfiguredPaymentProvider().createIntent({
      amountMinor: 100,
      currencyCode: "EGP",
      orderId: "order-id",
    });
    expect(result.status).toBe("not_configured");
    expect(result.reference).toBeNull();
  });

  it("mock email does not claim delivery", async () => {
    const result = await new MockEmailProvider().send({
      to: "customer@example.com",
      subject: "Test",
      text: "Test",
    });
    expect(result).toEqual({ status: "mock", sent: false });
  });

  it("mock WhatsApp does not claim delivery", async () => {
    const result = await new MockWhatsAppProvider().send({
      phone: "1000000000",
      text: "Test",
    });
    expect(result).toEqual({ status: "mock", sent: false });
  });
});
