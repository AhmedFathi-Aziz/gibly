"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/get-session";
import {
  auditLogs,
  notifications,
  productImages,
  productRequests,
  requestedProducts,
  requestStatusEvents,
} from "@/lib/db/schema";

const productSchema = z.object({
  name: z.string().trim().min(2).max(200),
  productUrl: z.string().trim().url().max(2000).optional(),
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

export async function createProductRequest(formData: FormData) {
  const { env, db, session } = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }

  const input = z
    .object({
      originCountryCode: z
        .string()
        .trim()
        .regex(/^[A-Z]{2}$/),
      destinationCountryCode: z
        .string()
        .trim()
        .regex(/^[A-Z]{2}$/),
      customerNotes: z.string().trim().max(3000).optional(),
      products: z.array(productSchema).min(1).max(20),
    })
    .parse({
      originCountryCode: String(
        formData.get("originCountryCode") ?? "",
      ).toUpperCase(),
      destinationCountryCode: String(
        formData.get("destinationCountryCode") ?? "",
      ).toUpperCase(),
      customerNotes: formData.get("customerNotes") || undefined,
      products: JSON.parse(String(formData.get("products") ?? "[]")),
    });

  if (input.originCountryCode === input.destinationCountryCode) {
    throw new Error("Origin and destination countries must be different.");
  }
  if (!(
    (input.originCountryCode === "EG" &&
      input.destinationCountryCode === "AE") ||
    (input.originCountryCode === "AE" && input.destinationCountryCode === "EG")
  )) {
    throw new Error(
      "Only Egypt to UAE and UAE to Egypt requests are currently supported.",
    );
  }

  const now = new Date();
  const requestId = crypto.randomUUID();

  await db.insert(productRequests).values({
    id: requestId,
    customerUserId: session.user.id,
    originCountryCode: input.originCountryCode,
    destinationCountryCode: input.destinationCountryCode,
    status: "request_submitted",
    customerNotes: input.customerNotes,
    createdAt: now,
    updatedAt: now,
  });

  await db.insert(requestStatusEvents).values({
    id: crypto.randomUUID(),
    requestId,
    previousStatus: null,
    newStatus: "request_submitted",
    changedByUserId: session.user.id,
    note: "Submitted by customer",
    createdAt: now,
  });

  for (let index = 0; index < input.products.length; index += 1) {
    const product = input.products[index];
    const requestedProductId = crypto.randomUUID();

    await db.insert(requestedProducts).values({
      id: requestedProductId,
      requestId,
      name: product.name,
      productUrl: product.productUrl,
      description: product.description,
      categoryId: product.categoryId,
      quantity: product.quantity,
      preferredSize: product.preferredSize,
      preferredColor: product.preferredColor,
      variations: product.variations,
      additionalNotes: product.additionalNotes,
      createdAt: now,
    });

    const files = formData
      .getAll(`productImage_${index}`)
      .filter(
        (value): value is File =>
          typeof File !== "undefined" &&
          value instanceof File &&
          value.size > 0,
      );

    for (const file of files) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Only JPG, PNG, and WebP images are allowed.");
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error("Each product image must be 5 MB or smaller.");
      }

      const extension =
        file.type === "image/png"
          ? "png"
          : file.type === "image/webp"
            ? "webp"
            : "jpg";
      const r2Key = `requests/${requestId}/products/${requestedProductId}/${crypto.randomUUID()}.${extension}`;
      await env.GIBLY_ASSETS.put(r2Key, file, {
        httpMetadata: { contentType: file.type },
      });
      await db.insert(productImages).values({
        id: crypto.randomUUID(),
        requestId,
        requestedProductId,
        r2Key,
        originalName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        createdAt: now,
      });
    }
  }

  await db.insert(notifications).values({
    id: crypto.randomUUID(),
    userId: session.user.id,
    type: "request_submitted",
    title: "Product request submitted",
    message: "Your request was submitted and is waiting for Gibly review.",
    createdAt: now,
  });

  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "product_request.created",
    entityType: "product_request",
    entityId: requestId,
    detailsJson: JSON.stringify({
      productCount: input.products.length,
      originCountryCode: input.originCountryCode,
      destinationCountryCode: input.destinationCountryCode,
    }),
    createdAt: now,
  });

  redirect(`/dashboard/requests/${requestId}`);
}
