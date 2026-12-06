import { desc, eq } from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import { customerProfiles, users } from "@/lib/db/schema";
import { updateCustomerStatus } from "./actions";
import { formatAdminDate, formatAdminStatus } from "@/lib/admin/format";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";

export default async function AdminCustomersPage() {
  await connection();
  const { db } = await getAuthorizedAdminContext(["customers.manage"]);
  const customers = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      status: customerProfiles.status,
      phone: customerProfiles.phone,
      createdAt: customerProfiles.createdAt,
    })
    .from(users)
    .innerJoin(customerProfiles, eq(customerProfiles.userId, users.id))
    .orderBy(desc(customerProfiles.createdAt));

  return (
    <div>
      <p className="text-sm font-bold text-brand-gold-strong">إدارة الحسابات</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-[-0.035em]">
        العملاء
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        راجع بيانات العملاء وغيّر حالة الحساب عند الحاجة.
      </p>
      {customers.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-border bg-white p-8 text-center">
          <p className="font-bold">لا توجد حسابات عملاء حتى الآن</p>
          <p className="mt-2 text-sm text-muted-foreground">
            ستظهر حسابات العملاء الجديدة هنا.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4">
          {customers.map((customer) => (
            <article
              key={customer.id}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-bold">{customer.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {customer.email}
                  {customer.phone ? ` · ${customer.phone}` : ""}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  تاريخ التسجيل: {formatAdminDate(customer.createdAt)}
                </p>
              </div>
              <form
                action={updateCustomerStatus}
                className="flex items-center gap-2"
              >
                <input
                  type="hidden"
                  name="customerUserId"
                  value={customer.id}
                />
                <select
                  name="status"
                  defaultValue={customer.status}
                  aria-label={`حالة العميل ${customer.name}`}
                  className="h-10 rounded-xl border border-border px-3"
                >
                  <option value="active">{formatAdminStatus("active")}</option>
                  <option value="suspended">
                    {formatAdminStatus("suspended")}
                  </option>
                </select>
                <PendingSubmitButton className="h-10 rounded-full bg-primary px-4 text-sm font-bold text-white">
                  حفظ الحالة
                </PendingSubmitButton>
              </form>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
