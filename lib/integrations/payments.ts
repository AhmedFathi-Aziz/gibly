import type { IntegrationHealth } from "./types";

export type CreatePaymentIntentInput = {
  amountMinor: number;
  currencyCode: string;
  orderId: string;
};

export type PaymentIntentResult = {
  status: "not_configured";
  provider: "unconfigured";
  reference: null;
};

export interface PaymentProvider {
  readonly health: IntegrationHealth;
  createIntent(input: CreatePaymentIntentInput): Promise<PaymentIntentResult>;
  verify(reference: string): Promise<{
    status: "pending";
    provider: "unconfigured";
  }>;
}

export class UnconfiguredPaymentProvider implements PaymentProvider {
  readonly health: IntegrationHealth = {
    name: "payment",
    status: "unconfigured",
    realCallsEnabled: false,
  };

  async createIntent(
    _input: CreatePaymentIntentInput,
  ): Promise<PaymentIntentResult> {
    void _input;
    return {
      status: "not_configured",
      provider: "unconfigured",
      reference: null,
    };
  }

  async verify(): Promise<{
    status: "pending";
    provider: "unconfigured";
  }> {
    return {
      status: "pending",
      provider: "unconfigured",
    };
  }
}
