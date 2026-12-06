"use server";

import { and, eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authUserIdSchema } from "@/lib/auth/user-id";
import { employeeRoleIds } from "@/lib/auth/employee-roles";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import {
  auditLogs,
  internalNotes,
  productRequests,
  roles,
  requestStatusEvents,
  userRoles,
  users,
  orders,
  quotations,
} from "@/lib/db/schema";

export async function updateRequestStatus(formData: FormData) {
  const input = z
    .object({
      requestId: z.string().uuid(),
      status: z.enum([
        "request_submitted",
        "under_review",
        "quotation_prepared",
        "awaiting_customer_approval",
        "quotation_rejected",
        "quotation_clarification",
        "awaiting_payment",
        "cancelled",
      ]),
      note: z.string().trim().max(2000).optional(),
    })
    .parse({
      requestId: formData.get("requestId"),
      status: formData.get("status"),
      note: formData.get("note") || undefined,
    });
  const { db, session } = await getAuthorizedAdminContext(["requests.manage"]);
  if (!session) redirect("/sign-in");

  const [request] = await db
    .select()
    .from(productRequests)
    .where(eq(productRequests.id, input.requestId))
    .limit(1);
  if (!request) throw new Error("Request not found.");
  if (request.status === input.status) {
    redirect(`/admin/requests/${input.requestId}`);
  }
  if (
    input.status === "under_review" &&
    request.status !== "request_submitted"
  ) {
    throw new Error("Only newly submitted requests can enter review.");
  }
  if (input.status === "cancelled") {
    const [existingOrder] = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.requestId, request.id))
      .limit(1);
    if (existingOrder) {
      throw new Error(
        "Requests with a created order cannot be cancelled here.",
      );
    }
    await db
      .update(quotations)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(
        and(
          eq(quotations.requestId, request.id),
          inArray(quotations.status, [
            "draft",
            "sent",
            "clarification_requested",
          ]),
        ),
      );
  }

  const now = new Date();
  await db
    .update(productRequests)
    .set({ status: input.status, updatedAt: now })
    .where(eq(productRequests.id, input.requestId));
  await db.insert(requestStatusEvents).values({
    id: crypto.randomUUID(),
    requestId: input.requestId,
    previousStatus: request.status,
    newStatus: input.status,
    changedByUserId: session.user.id,
    note: input.note,
    createdAt: now,
  });
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "product_request.status_updated",
    entityType: "product_request",
    entityId: input.requestId,
    detailsJson: JSON.stringify({
      previousStatus: request.status,
      newStatus: input.status,
    }),
    createdAt: now,
  });
  redirect(`/admin/requests/${input.requestId}`);
}

export async function assignRequest(formData: FormData) {
  const input = z
    .object({
      requestId: z.string().uuid(),
      employeeUserId: authUserIdSchema.optional(),
    })
    .parse({
      requestId: formData.get("requestId"),
      employeeUserId: formData.get("employeeUserId") || undefined,
    });
  const { db, session } = await getAuthorizedAdminContext(["requests.manage"]);
  if (!session) redirect("/sign-in");

  if (input.employeeUserId) {
    const [employee] = await db
      .select({ id: users.id })
      .from(users)
      .innerJoin(userRoles, eq(userRoles.userId, users.id))
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(
        and(
          eq(users.id, input.employeeUserId),
          inArray(roles.id, employeeRoleIds),
        ),
      )
      .limit(1);

    if (!employee) {
      throw new Error("Selected assignee is not an eligible employee.");
    }
  }

  const now = new Date();
  await db
    .update(productRequests)
    .set({
      assignedEmployeeUserId: input.employeeUserId,
      updatedAt: now,
    })
    .where(eq(productRequests.id, input.requestId));
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "product_request.assignment_updated",
    entityType: "product_request",
    entityId: input.requestId,
    detailsJson: JSON.stringify({
      employeeUserId: input.employeeUserId ?? null,
    }),
    createdAt: now,
  });
  redirect(`/admin/requests/${input.requestId}`);
}

export async function addInternalRequestNote(formData: FormData) {
  const input = z
    .object({
      requestId: z.string().uuid(),
      body: z.string().trim().min(3).max(4000),
    })
    .parse({
      requestId: formData.get("requestId"),
      body: formData.get("body"),
    });
  const { db, session } = await getAuthorizedAdminContext(["requests.manage"]);
  if (!session) redirect("/sign-in");

  await db.insert(internalNotes).values({
    id: crypto.randomUUID(),
    requestId: input.requestId,
    authorUserId: session.user.id,
    body: input.body,
    createdAt: new Date(),
  });
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: session.user.id,
    action: "product_request.internal_note_added",
    entityType: "product_request",
    entityId: input.requestId,
    createdAt: new Date(),
  });
  redirect(`/admin/requests/${input.requestId}`);
}
