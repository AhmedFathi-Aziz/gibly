export function calculatePaymentConfirmation({
  quotationTotalMinor,
  confirmedTotalMinor,
  paymentAmountMinor,
}: {
  quotationTotalMinor: number;
  confirmedTotalMinor: number;
  paymentAmountMinor: number;
}) {
  if (
    !Number.isSafeInteger(quotationTotalMinor) ||
    !Number.isSafeInteger(confirmedTotalMinor) ||
    !Number.isSafeInteger(paymentAmountMinor) ||
    quotationTotalMinor <= 0 ||
    confirmedTotalMinor < 0 ||
    paymentAmountMinor <= 0
  ) {
    throw new Error(
      "Payment amounts must be valid positive minor-unit values.",
    );
  }

  const nextConfirmedTotalMinor = confirmedTotalMinor + paymentAmountMinor;
  if (nextConfirmedTotalMinor > quotationTotalMinor) {
    throw new Error("Confirmed payments cannot exceed the quotation total.");
  }

  return {
    confirmedTotalMinor: nextConfirmedTotalMinor,
    isFullyPaid: nextConfirmedTotalMinor === quotationTotalMinor,
  };
}
