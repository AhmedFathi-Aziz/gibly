import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { GiblyLogo } from "@/components/gibly-logo";
import { createAuth } from "@/lib/auth";
import { createDatabase } from "@/lib/db/client";
import { addresses, customerProfiles, users } from "@/lib/db/schema";
import { addAddress, signOutAccount, updateProfile } from "./actions";

export const instant = false;

export default async function AccountPage() {
  await connection();
  const { env } = await getCloudflareContext({ async: true });
  const auth = createAuth(env.DB as D1Database, {
    BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET as string | undefined,
    BETTER_AUTH_URL: env.BETTER_AUTH_URL as string | undefined,
    NEXTJS_ENV: env.NEXTJS_ENV as string | undefined,
  });
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/sign-in?callbackUrl=/account");
  }

  const db = createDatabase(env.DB as D1Database);
  const [profile] = await db
    .select({
      name: users.name,
      email: users.email,
      phone: customerProfiles.phone,
      preferredLocale: customerProfiles.preferredLocale,
    })
    .from(users)
    .leftJoin(customerProfiles, eq(customerProfiles.userId, users.id))
    .where(eq(users.id, session.user.id))
    .limit(1);
  const customerAddresses = await db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, session.user.id))
    .orderBy(addresses.isDefault);

  return (
    <main className="min-h-screen bg-background px-5 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <div>
            <Link href="/" aria-label="Gibly">
              <GiblyLogo size={36} name="Gibly" />
            </Link>
            <h1 className="mt-4 text-4xl font-semibold tracking-[-0.035em]">
              Your account
            </h1>
          </div>
          <form action={signOutAccount}>
            <button
              type="submit"
              className="h-10 rounded-full border border-border px-4 text-sm font-bold"
            >
              Sign out
            </button>
          </form>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <form
            action={updateProfile}
            className="rounded-3xl border border-border bg-white p-6"
          >
            <h2 className="text-xl font-bold">Profile</h2>
            <label className="mt-6 block text-sm font-semibold" htmlFor="name">
              Full name
            </label>
            <input
              id="name"
              name="name"
              defaultValue={profile?.name ?? session.user.name}
              required
              className="mt-2 h-11 w-full rounded-xl border border-border px-3"
            />
            <label className="mt-5 block text-sm font-semibold" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              value={profile?.email ?? session.user.email}
              readOnly
              className="mt-2 h-11 w-full rounded-xl border border-border bg-surface-subtle px-3"
            />
            <label className="mt-5 block text-sm font-semibold" htmlFor="phone">
              Phone
            </label>
            <input
              id="phone"
              name="phone"
              defaultValue={profile?.phone ?? ""}
              className="mt-2 h-11 w-full rounded-xl border border-border px-3"
            />
            <label
              className="mt-5 block text-sm font-semibold"
              htmlFor="preferredLocale"
            >
              Preferred language
            </label>
            <select
              id="preferredLocale"
              name="preferredLocale"
              defaultValue={profile?.preferredLocale ?? "en"}
              className="mt-2 h-11 w-full rounded-xl border border-border px-3"
            >
              <option value="en">English</option>
              <option value="ar">Arabic</option>
            </select>
            <button
              type="submit"
              className="mt-6 h-11 rounded-full bg-primary px-5 text-sm font-bold text-white"
            >
              Save profile
            </button>
          </form>

          <form
            action={addAddress}
            className="rounded-3xl border border-border bg-white p-6"
          >
            <h2 className="text-xl font-bold">Add delivery address</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                ["label", "Label", "Home"],
                ["fullName", "Recipient name", ""],
                ["phone", "Phone", ""],
                ["line1", "Address line 1", ""],
                ["line2", "Address line 2", ""],
                ["city", "City", ""],
                ["stateProvince", "State / province", ""],
                ["postalCode", "Postal code", ""],
              ].map(([name, label, placeholder]) => (
                <label
                  key={name}
                  className="text-sm font-semibold"
                  htmlFor={name}
                >
                  {label}
                  <input
                    id={name}
                    name={name}
                    placeholder={placeholder}
                    required={[
                      "label",
                      "fullName",
                      "phone",
                      "line1",
                      "city",
                    ].includes(name)}
                    className="mt-2 h-11 w-full rounded-xl border border-border px-3"
                  />
                </label>
              ))}
            </div>
            <label
              className="mt-4 block text-sm font-semibold"
              htmlFor="countryCode"
            >
              Country code
            </label>
            <input
              id="countryCode"
              name="countryCode"
              defaultValue="EG"
              maxLength={2}
              pattern="[A-Za-z]{2}"
              required
              className="mt-2 h-11 w-full rounded-xl border border-border px-3 uppercase"
            />
            <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" name="isDefault" />
              Make this the default address
            </label>
            <button
              type="submit"
              className="mt-6 h-11 rounded-full bg-brand-gold px-5 text-sm font-bold text-foreground"
            >
              Add address
            </button>
          </form>
        </div>

        <section className="mt-6 rounded-3xl border border-border bg-white p-6">
          <h2 className="text-xl font-bold">Saved addresses</h2>
          {customerAddresses.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No delivery addresses have been added.
            </p>
          ) : (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {customerAddresses.map((address) => (
                <article
                  key={address.id}
                  className="rounded-2xl border border-border p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold">{address.label}</h3>
                    {address.isDefault ? (
                      <span className="rounded-full bg-brand-gold-soft px-2 py-1 text-xs font-bold text-brand-gold-strong">
                        Default
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {address.fullName}
                    <br />
                    {address.line1}
                    {address.line2 ? `, ${address.line2}` : ""}
                    <br />
                    {address.city}
                    {address.postalCode ? ` ${address.postalCode}` : ""},{" "}
                    {address.countryCode}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
