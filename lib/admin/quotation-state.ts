const editableQuotationStatuses = [
  "draft",
  "sent",
  "clarification_requested",
] as const;

export function canEditQuotation(status: string, hasOrder: boolean) {
  return (
    editableQuotationStatuses.some(
      (editableStatus) => editableStatus === status,
    ) ||
    (status === "accepted" && !hasOrder)
  );
}
