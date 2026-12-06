"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { auditLogs, userRoles } from "@/lib/db/schema";

export async function assignEmployeeRole(formData: FormData) {
  const input = z
    .object({
      userId: z.string().uuid(),
      roleId: z.enum([
        "customer_support",
        "purchasing",
        "operations",
        "finance",
        "administrator",
        "super_admin",
      ]),
    })
    .parse({
      userId: formData.get("userId"),
      roleId: formData.get("roleId"),
    });
  const { db, session } = await getAuthorizedAdminContext(["employees.manage"]);
  if (!session) redirect("/sign-in");

  await db.delete(userRoles).where(eq(userRoles.userId, input.userId));
  await db.insert(userRoles).values({
    userId: input.userId,
    roleId: input.roleId,
  });
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "employee.role_assigned",
    entityType: "user",
    entityId: input.userId,
    detailsJson: JSON.stringify({ roleId: input.roleId }),
    createdAt: new Date(),
  });
  redirect("/admin/employees");
}
