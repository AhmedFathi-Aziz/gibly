import { desc, eq, ne } from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import { roles, userRoles, users } from "@/lib/db/schema";
import { assignEmployeeRole } from "./actions";
import { formatAdminRole } from "@/lib/admin/format";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";

export default async function AdminEmployeesPage() {
  await connection();
  const { db } = await getAuthorizedAdminContext(["employees.manage"]);
  const employees = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      roleId: roles.id,
    })
    .from(users)
    .innerJoin(userRoles, eq(userRoles.userId, users.id))
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(ne(roles.id, "customer"))
    .orderBy(desc(users.createdAt));

  const allUsers = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
    })
    .from(users)
    .orderBy(desc(users.createdAt));
  const allRoles = await db.select().from(roles);

  return (
    <div>
      <p className="text-sm font-bold text-brand-gold-strong">إدارة الوصول</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-[-0.035em]">
        الموظفون والصلاحيات
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        أدر أدوار الفريق. تغيير الدور يستبدل صلاحيات الحساب الحالية.
      </p>
      <section className="mt-8 rounded-3xl border border-border bg-white p-6">
        <h2 className="text-xl font-bold">تعيين دور لحساب</h2>
        <form
          action={assignEmployeeRole}
          className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
        >
          <label className="text-sm font-semibold">
            حساب المستخدم
            <select
              name="userId"
              required
              className="mt-2 h-11 w-full rounded-xl border border-border px-3"
            >
              <option value="">اختر حسابًا</option>
              {allUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} · {user.email}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold">
            الدور الجديد
            <select
              name="roleId"
              required
              className="mt-2 h-11 w-full rounded-xl border border-border px-3"
            >
              <option value="">اختر الدور</option>
              {allRoles
                .filter((role) => role.id !== "customer")
                .map((role) => (
                  <option key={role.id} value={role.id}>
                    {formatAdminRole(role.id)}
                  </option>
                ))}
            </select>
          </label>
          <PendingSubmitButton className="h-11 self-end rounded-full bg-primary px-5 text-sm font-bold text-white">
            حفظ الدور
          </PendingSubmitButton>
        </form>
      </section>
      <section className="mt-6 rounded-3xl border border-border bg-white p-6">
        <h2 className="text-xl font-bold">أعضاء الفريق الإداري</h2>
        {employees.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            لا يوجد موظفون أو مشرفون مضافون حتى الآن.
          </p>
        ) : (
          <div className="mt-4 grid gap-3">
            {employees.map((employee) => (
              <article
                key={employee.id}
                className="rounded-xl border border-border p-4"
              >
                <p className="font-bold">{employee.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {employee.email} · {formatAdminRole(employee.roleId)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
