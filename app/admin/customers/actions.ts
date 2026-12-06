"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { authUserIdSchema } from "@/lib/auth/user-id";
import { auditLogs, customerProfiles } from "@/lib/db/schema";

export async function updateCustomerStatus(formData: FormData) {
  const input = z
    .object({
      customerUserId: authUserIdSchema,
      status: z.enum(["active", "suspended"]),
    })
    .parse({
      customerUserId: formData.get("customerUserId"),
      status: formData.get("status"),
    });
  const { db, session } = await getAuthorizedAdminContext(["customers.manage"]);
  if (!session) redirect("/sign-in");

  const now = new Date();
  await db
    .update(customerProfiles)
    .set({ status: input.status, updatedAt: now })
    .where(eq(customerProfiles.userId, input.customerUserId));
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "customer.status_updated",
    entityType: "customer",
    entityId: input.customerUserId,
    detailsJson: JSON.stringify({ status: input.status }),
    createdAt: now,
  });
  redirect("/admin/customers");
}
