import type { IntegrationHealth } from "./types";

export type ExchangeRateResult =
  | {
      status: "unconfigured";
      rateMinor: null;
    }
  | {
      status: "ready";
      rateMinor: number;
    };

export interface ExchangeRateProvider {
  readonly health: IntegrationHealth;
  getRate(
    baseCurrencyCode: string,
    quoteCurrencyCode: string,
  ): Promise<ExchangeRateResult>;
}

export class UnconfiguredExchangeRateProvider implements ExchangeRateProvider {
  readonly health: IntegrationHealth = {
    name: "exchange_rate",
    status: "unconfigured",
    realCallsEnabled: false,
  };

  async getRate(
    _baseCurrencyCode: string,
    _quoteCurrencyCode: string,
  ): Promise<ExchangeRateResult> {
    void _baseCurrencyCode;
    void _quoteCurrencyCode;
    return {
      status: "unconfigured",
      rateMinor: null,
    };
  }
}
