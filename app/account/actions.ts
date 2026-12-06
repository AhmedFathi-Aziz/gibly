"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createAuth } from "@/lib/auth";
import { createDatabase } from "@/lib/db/client";
import { addresses, auditLogs, customerProfiles, users } from "@/lib/db/schema";

async function getSession() {
  const { env } = await getCloudflareContext({ async: true });
  const auth = createAuth(env.DB as D1Database, {
    BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET as string | undefined,
    BETTER_AUTH_URL: env.BETTER_AUTH_URL as string | undefined,
    NEXTJS_ENV: env.NEXTJS_ENV as string | undefined,
  });
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/sign-in");
  }

  return { env, db: createDatabase(env.DB as D1Database), session };
}

export async function updateProfile(formData: FormData) {
  const input = z
    .object({
      name: z.string().trim().min(2).max(100),
      phone: z.string().trim().max(32).optional(),
      preferredLocale: z.enum(["en", "ar"]),
    })
    .parse({
      name: formData.get("name"),
      phone: formData.get("phone") || undefined,
      preferredLocale: formData.get("preferredLocale"),
    });
  const { db, session } = await getSession();
  const now = new Date();

  await db
    .update(users)
    .set({ name: input.name, updatedAt: now })
    .where(eq(users.id, session.user.id));

  await db
    .insert(customerProfiles)
    .values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      phone: input.phone,
      preferredLocale: input.preferredLocale,
      status: "active",
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: customerProfiles.userId,
      set: {
        phone: input.phone,
        preferredLocale: input.preferredLocale,
        updatedAt: now,
      },
    });

  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "customer.profile.updated",
    entityType: "customer_profile",
    entityId: session.user.id,
    detailsJson: JSON.stringify({
      preferredLocale: input.preferredLocale,
    }),
    createdAt: now,
  });

  redirect("/account");
}

export async function addAddress(formData: FormData) {
  const input = z
    .object({
      label: z.string().trim().min(1).max(50),
      fullName: z.string().trim().min(2).max(100),
      phone: z.string().trim().min(5).max(32),
      line1: z.string().trim().min(3).max(200),
      line2: z.string().trim().max(200).optional(),
      city: z.string().trim().min(2).max(100),
      stateProvince: z.string().trim().max(100).optional(),
      postalCode: z.string().trim().max(20).optional(),
      countryCode: z
        .string()
        .trim()
        .regex(/^[A-Z]{2}$/),
      isDefault: z.boolean(),
    })
    .parse({
      label: formData.get("label"),
      fullName: formData.get("fullName"),
      phone: formData.get("phone"),
      line1: formData.get("line1"),
      line2: formData.get("line2") || undefined,
      city: formData.get("city"),
      stateProvince: formData.get("stateProvince") || undefined,
      postalCode: formData.get("postalCode") || undefined,
      countryCode: String(formData.get("countryCode") ?? "").toUpperCase(),
      isDefault: formData.get("isDefault") === "on",
    });
  const { db, session } = await getSession();
  const now = new Date();

  if (input.isDefault) {
    await db
      .update(addresses)
      .set({ isDefault: false, updatedAt: now })
      .where(eq(addresses.userId, session.user.id));
  }

  await db.insert(addresses).values({
    id: crypto.randomUUID(),
    userId: session.user.id,
    label: input.label,
    fullName: input.fullName,
    phone: input.phone,
    line1: input.line1,
    line2: input.line2,
    city: input.city,
    stateProvince: input.stateProvince,
    postalCode: input.postalCode,
    countryCode: input.countryCode,
    isDefault: input.isDefault,
    createdAt: now,
    updatedAt: now,
  });

  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "customer.address.created",
    entityType: "address",
    entityId: session.user.id,
    createdAt: now,
  });

  redirect("/account");
}

export async function signOutAccount() {
  const { env } = await getCloudflareContext({ async: true });
  const auth = createAuth(env.DB as D1Database, {
    BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET as string | undefined,
    BETTER_AUTH_URL: env.BETTER_AUTH_URL as string | undefined,
    NEXTJS_ENV: env.NEXTJS_ENV as string | undefined,
  });

  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}
