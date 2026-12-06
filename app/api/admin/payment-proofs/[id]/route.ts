import { and, eq } from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { orderDocuments } from "@/lib/db/schema";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { db, env } = await getAuthorizedAdminContext(["payments.manage"]);
  const [document] = await db
    .select({
      r2Key: orderDocuments.r2Key,
      mimeType: orderDocuments.mimeType,
    })
    .from(orderDocuments)
    .where(
      and(
        eq(orderDocuments.id, id),
        eq(orderDocuments.documentType, "payment_proof"),
      ),
    )
    .limit(1);
  if (!document) return new Response("Not found", { status: 404 });

  const file = await env.GIBLY_ASSETS.get(document.r2Key, "arrayBuffer");
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(file, {
    headers: {
      "Content-Type": document.mimeType,
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
