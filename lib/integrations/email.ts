import type { IntegrationHealth } from "./types";

export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
};

export interface EmailProvider {
  readonly health: IntegrationHealth;
  send(message: EmailMessage): Promise<{
    status: "mock";
    sent: false;
  }>;
}

export class MockEmailProvider implements EmailProvider {
  readonly health: IntegrationHealth = {
    name: "email",
    status: "mock",
    realCallsEnabled: false,
  };

  async send(_message: EmailMessage): Promise<{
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
