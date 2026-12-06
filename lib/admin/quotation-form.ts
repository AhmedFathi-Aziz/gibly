import { z } from "zod";

const quotationItemSchema = z.object({
  description: z.string().trim().min(2).max(500),
  quantity: z.coerce.number().int().min(1).max(99),
  unitPriceMinor: z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  currencyCode: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}$/),
});

const quotationItemsSchema = z.array(quotationItemSchema).min(1).max(50);

export function parseQuotationItems(formData: FormData) {
  const descriptions = formData.getAll("itemDescription");
  const quantities = formData.getAll("itemQuantity");
  const unitPrices = formData.getAll("itemUnitPriceMinor");
  const currencies = formData.getAll("itemCurrencyCode");

  if (
    [quantities, unitPrices, currencies].some(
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
    })),
  );
}
