import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createAuth } from "@/lib/auth";
import { createDatabase } from "@/lib/db/client";
import { customerProfiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function getServerSession(
  options: { redirectToSignIn?: boolean } = {},
) {
  const { env } = await getCloudflareContext({ async: true });
  const auth = createAuth(env.DB as D1Database, {
    BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET as string | undefined,
    BETTER_AUTH_URL: env.BETTER_AUTH_URL as string | undefined,
    NEXTJS_ENV: env.NEXTJS_ENV as string | undefined,
  });
  const session = await auth.api.getSession({ headers: await headers() });
  const db = createDatabase(env.DB as D1Database);

  if (!session && options.redirectToSignIn !== false) {
    redirect("/sign-in");
  }

  if (session) {
    const [profile] = await db
      .select({ status: customerProfiles.status })
      .from(customerProfiles)
      .where(eq(customerProfiles.userId, session.user.id))
      .limit(1);
    if (profile?.status === "suspended") {
      redirect("/sign-in?reason=suspended");
    }
  }

  return {
    env,
    db,
    session,
  };
}
