import { eq } from "drizzle-orm";
import { getServerSession } from "@/lib/auth/get-session";
import {
  permissions,
  productImages,
  productRequests,
  rolePermissions,
  roles,
  userRoles,
} from "@/lib/db/schema";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { db, env, session } = await getServerSession({
    redirectToSignIn: false,
  });
  if (!session) return new Response("Unauthorized", { status: 401 });

  const [image] = await db
    .select({
      r2Key: productImages.r2Key,
      mimeType: productImages.mimeType,
      customerUserId: productRequests.customerUserId,
    })
    .from(productImages)
    .innerJoin(productRequests, eq(productRequests.id, productImages.requestId))
    .where(eq(productImages.id, id))
    .limit(1);
  if (!image) return new Response("Not found", { status: 404 });

  if (image.customerUserId !== session.user.id) {
    const assigned = await db
      .select({
        roleId: roles.id,
        roleName: roles.name,
        permissionName: permissions.name,
      })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .innerJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(userRoles.userId, session.user.id));
    const canReviewRequests = assigned.some(
      (row) =>
        row.roleId === "super_admin" ||
        row.roleName === "Super Admin" ||
        ["requests.read", "requests.manage", "quotations.manage"].includes(
          row.permissionName,
        ),
    );
    if (!canReviewRequests) {
      return new Response("Forbidden", { status: 403 });
    }
  }

  const imageBytes = await env.GIBLY_ASSETS.get(image.r2Key, "arrayBuffer");
  if (!imageBytes) return new Response("Not found", { status: 404 });

  return new Response(imageBytes, {
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
