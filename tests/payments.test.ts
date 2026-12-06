import { describe, expect, it } from "vitest";
import { calculatePaymentConfirmation } from "../lib/payments";

describe("calculatePaymentConfirmation", () => {
  it("allows partial confirmed payments without marking the quotation paid", () => {
    expect(
      calculatePaymentConfirmation({
        quotationTotalMinor: 10_000,
        confirmedTotalMinor: 2_500,
        paymentAmountMinor: 2_000,
      }),
    ).toEqual({ confirmedTotalMinor: 4_500, isFullyPaid: false });
  });

  it("marks the quotation paid only when confirmed payments match its total", () => {
    expect(
      calculatePaymentConfirmation({
        quotationTotalMinor: 10_000,
        confirmedTotalMinor: 6_000,
        paymentAmountMinor: 4_000,
      }),
    ).toEqual({ confirmedTotalMinor: 10_000, isFullyPaid: true });
  });

  it("rejects confirmations that exceed the quotation total", () => {
    expect(() =>
      calculatePaymentConfirmation({
        quotationTotalMinor: 10_000,
        confirmedTotalMinor: 8_000,
        paymentAmountMinor: 2_001,
      }),
    ).toThrow("Confirmed payments cannot exceed the quotation total.");
  });
});
