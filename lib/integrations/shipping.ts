import type { IntegrationHealth } from "./types";

export type CreateManualShipmentInput = {
  orderId: string;
  providerName?: string;
  trackingNumber?: string;
};

export interface ShippingProvider {
  readonly health: IntegrationHealth;
  createOrUpdate(input: CreateManualShipmentInput): Promise<{
    status: "manual";
    provider: "manual";
  }>;
}

export class ManualShippingProvider implements ShippingProvider {
  readonly health: IntegrationHealth = {
    name: "shipping",
    status: "manual",
    realCallsEnabled: false,
  };

  async createOrUpdate(): Promise<{
    status: "manual";
    provider: "manual";
  }> {
    return {
      status: "manual",
      provider: "manual",
    };
  }
}
