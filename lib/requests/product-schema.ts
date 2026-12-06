import { z } from "zod";

export const productRequestSchema = z.object({
  name: z.string().trim().min(2).max(200),
  productUrl: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === ""
        ? undefined
        : value,
    z.string().trim().url().max(2000).optional(),
  ),
  description: z.string().trim().min(10).max(3000),
  categoryId: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() ? value.trim() : undefined,
    z.string().trim().min(1).optional(),
  ),
  quantity: z.coerce.number().int().min(1).max(99),
  preferredSize: z.string().trim().max(100).optional(),
  preferredColor: z.string().trim().max(100).optional(),
  variations: z.string().trim().max(500).optional(),
  additionalNotes: z.string().trim().max(2000).optional(),
});
