export type AdapterStatus = "ready" | "manual" | "mock" | "unconfigured";

export type IntegrationHealth = {
  name: string;
  status: AdapterStatus;
  realCallsEnabled: boolean;
};
