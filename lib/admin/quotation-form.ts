import { z } from "zod";

const quotationItemSchema = z.object({
  description: z.string().trim().min(2).max(500),
  quantity: z.coerce.number().int().min(1).max(99),
  unitPriceMinor: z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  currencyCode: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}$/),
  requestedProductId: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.string().uuid().optional(),
  ),
});

const quotationItemsSchema = z.array(quotationItemSchema).min(1).max(50);

export function parseQuotationItems(formData: FormData) {
  const descriptions = formData.getAll("itemDescription");
  const quantities = formData.getAll("itemQuantity");
  const unitPrices = formData.getAll("itemUnitPriceMinor");
  const currencies = formData.getAll("itemCurrencyCode");
  const requestedProductIds = formData.getAll("itemRequestedProductId");

  if (
    [quantities, unitPrices, currencies, requestedProductIds].some(
      (entries) => entries.length !== descriptions.length,
    )
  ) {
    throw new Error("بيانات الأصناف غير مكتملة.");
  }

  return quotationItemsSchema.parse(
    descriptions.map((description, index) => ({
      description,
      quantity: quantities[index],
      unitPriceMinor: unitPrices[index],
      currencyCode:
        typeof currencies[index] === "string"
          ? currencies[index].toUpperCase()
          : currencies[index],
      requestedProductId: requestedProductIds[index],
    })),
  );
}
