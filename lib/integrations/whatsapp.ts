import type { IntegrationHealth } from "./types";

export type WhatsAppMessage = {
  phone: string;
  text: string;
};

export interface WhatsAppProvider {
  readonly health: IntegrationHealth;
  send(message: WhatsAppMessage): Promise<{
    status: "mock";
    sent: false;
  }>;
}

export class MockWhatsAppProvider implements WhatsAppProvider {
  readonly health: IntegrationHealth = {
    name: "whatsapp",
    status: "mock",
    realCallsEnabled: false,
  };

  async send(_message: WhatsAppMessage): Promise<{
    status: "mock";
    sent: false;
  }> {
    void _message;
    return {
      status: "mock",
      sent: false,
    };
  }
}
