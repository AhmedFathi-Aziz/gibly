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
import { productRequestSchema } from "@/lib/requests/product-schema";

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
      products: z.array(productRequestSchema).min(1).max(20),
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

  const uploadsByProduct = input.products.map((_, index) =>
    formData
      .getAll(`productImage_${index}`)
      .filter(
        (value): value is File =>
          typeof File !== "undefined" &&
          value instanceof File &&
          value.size > 0,
      ),
  );
  let totalUploadBytes = 0;
  for (const files of uploadsByProduct) {
    for (const file of files) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Only JPG, PNG, and WebP images are allowed.");
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error("Each product image must be 5 MB or smaller.");
      }
      totalUploadBytes += file.size;
      if (totalUploadBytes > 20 * 1024 * 1024) {
        throw new Error("Product images must total 20 MB or less per request.");
      }
    }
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

    for (const file of uploadsByProduct[index]) {
      const extension =
        file.type === "image/png"
          ? "png"
          : file.type === "image/webp"
            ? "webp"
            : "jpg";
      const assetKey = `requests/${requestId}/products/${requestedProductId}/${crypto.randomUUID()}.${extension}`;
      await env.GIBLY_ASSETS.put(assetKey, await file.arrayBuffer(), {
        metadata: { contentType: file.type },
      });
      await db.insert(productImages).values({
        id: crypto.randomUUID(),
        requestId,
        requestedProductId,
        r2Key: assetKey,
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
