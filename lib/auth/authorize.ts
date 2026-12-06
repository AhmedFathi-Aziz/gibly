import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getServerSession } from "./get-session";
import {
  permissions,
  rolePermissions,
  roles,
  userRoles,
} from "@/lib/db/schema";

export async function getAuthorizedAdminContext(requiredPermissions: string[]) {
  const context = await getServerSession();
  if (!context.session) {
    redirect("/sign-in");
  }

  const assigned = await context.db
    .select({
      roleId: roles.id,
      roleName: roles.name,
      permissionName: permissions.name,
    })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .innerJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(userRoles.userId, context.session.user.id));

  const roleIds = new Set(assigned.map((row) => row.roleId));
  const roleNames = new Set(assigned.map((row) => row.roleName));
  const permissionNames = new Set(assigned.map((row) => row.permissionName));

  const authorized =
    roleIds.has("super_admin") ||
    roleNames.has("Super Admin") ||
    requiredPermissions.some((permission) => permissionNames.has(permission));

  if (!authorized) {
    redirect("/dashboard");
  }

  return context;
}
