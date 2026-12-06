import { eq } from "drizzle-orm";
import { createDatabase } from "./client";
import { customerProfiles, users } from "./schema";

export async function getCustomerProfile(d1: D1Database, userId: string) {
  const db = createDatabase(d1);

  const [profile] = await db
    .select({
      userId: users.id,
      name: users.name,
      email: users.email,
      phone: customerProfiles.phone,
      preferredLocale: customerProfiles.preferredLocale,
      status: customerProfiles.status,
    })
    .from(users)
    .leftJoin(customerProfiles, eq(customerProfiles.userId, users.id))
    .where(eq(users.id, userId))
    .limit(1);

  return profile;
}
