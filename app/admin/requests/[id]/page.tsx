import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import {
  internalNotes,
  productImages,
  productRequests,
  requestedProducts,
  requestStatusEvents,
  roles,
  userRoles,
  users,
} from "@/lib/db/schema";
import {
  formatAdminCountry,
  formatAdminDate,
  formatAdminStatus,
} from "@/lib/admin/format";
import {
  addInternalRequestNote,
  assignRequest,
  updateRequestStatus,
} from "./actions";
import { employeeRoleIds } from "@/lib/auth/employee-roles";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";

export default async function AdminRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const { db } = await getAuthorizedAdminContext([
    "requests.read",
    "requests.manage",
  ]);
  const [request] = await db
    .select()
    .from(productRequests)
    .where(eq(productRequests.id, id))
    .limit(1);

  if (!request) {
    return (
      <div>
        <h1 className="text-2xl font-bold">الطلب غير موجود</h1>
        <Link
          href="/admin/requests"
          className="mt-3 inline-block text-brand-gold-strong"
        >
          العودة إلى طلبات المنتجات
        </Link>
      </div>
    );
  }

  const [products, images, customers, timeline, notes, employees] =
    await Promise.all([
      db
        .select()
        .from(requestedProducts)
        .where(eq(requestedProducts.requestId, request.id)),
      db
        .select({
          id: productImages.id,
          requestedProductId: productImages.requestedProductId,
          originalName: productImages.originalName,
        })
        .from(productImages)
        .where(eq(productImages.requestId, request.id)),
      db
        .select({ name: users.name, email: users.email })
        .from(users)
        .where(eq(users.id, request.customerUserId))
        .limit(1),
      db
        .select()
        .from(requestStatusEvents)
        .where(eq(requestStatusEvents.requestId, request.id))
        .orderBy(desc(requestStatusEvents.createdAt)),
      db
        .select({
          id: internalNotes.id,
          body: internalNotes.body,
          createdAt: internalNotes.createdAt,
          authorName: users.name,
        })
        .from(internalNotes)
        .leftJoin(users, eq(users.id, internalNotes.authorUserId))
        .where(eq(internalNotes.requestId, request.id))
        .orderBy(desc(internalNotes.createdAt)),
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
        })
        .from(users)
        .innerJoin(userRoles, eq(userRoles.userId, users.id))
        .innerJoin(roles, eq(userRoles.roleId, roles.id))
        .where(inArray(roles.id, employeeRoleIds)),
    ]);
  const customer = customers[0];

  return (
    <div>
      <Link
        href="/admin/requests"
        className="text-sm font-bold text-brand-gold-strong"
      >
        ← طلبات المنتجات
      </Link>
      <div className="mt-5 flex items-center justify-between">
        <h1 className="text-4xl font-semibold tracking-[-0.035em]">
          طلب {request.id.slice(0, 8)}
        </h1>
        <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
          {formatAdminStatus(request.status)}
        </span>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
        <section className="space-y-4">
          <article className="rounded-3xl border border-border bg-white p-6">
            <h2 className="text-lg font-bold">معلومات الطلب والعميل</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">اسم العميل</p>
                <p className="mt-1 font-bold">{customer?.name ?? "—"}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {customer?.email ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">مسار الشحن</p>
                <p className="mt-1 font-bold">
                  {formatAdminCountry(request.originCountryCode)} →{" "}
                  {formatAdminCountry(request.destinationCountryCode)}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  تاريخ الطلب: {formatAdminDate(request.createdAt)}
                </p>
              </div>
            </div>
            {request.customerNotes ? (
              <div className="mt-4 rounded-xl bg-surface-subtle p-4">
                <p className="text-xs font-bold text-muted-foreground">
                  ملاحظات العميل
                </p>
                <p className="mt-1 text-sm leading-7">
                  {request.customerNotes}
                </p>
              </div>
            ) : null}
          </article>
          {products.map((product) => (
            <article
              key={product.id}
              className="rounded-3xl border border-border bg-white p-6"
            >
              <h2 className="text-xl font-bold">{product.name}</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                {product.description}
              </p>
              <p className="mt-4 text-sm">
                <span className="font-bold">الكمية:</span> {product.quantity}
              </p>
              {product.productUrl ? (
                <a
                  href={product.productUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex text-sm font-bold text-brand-gold-strong underline"
                >
                  فتح رابط المنتج
                </a>
              ) : null}
              {product.preferredSize || product.preferredColor ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  {product.preferredSize
                    ? `المقاس: ${product.preferredSize}`
                    : ""}
                  {product.preferredSize && product.preferredColor ? " · " : ""}
                  {product.preferredColor
                    ? `اللون: ${product.preferredColor}`
                    : ""}
                </p>
              ) : null}
              {product.variations ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  خيارات المنتج: {product.variations}
                </p>
              ) : null}
              {product.additionalNotes ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  {product.additionalNotes}
                </p>
              ) : null}
              {images.some(
                (image) => image.requestedProductId === product.id,
              ) ? (
                <div className="mt-3 flex flex-wrap gap-3">
                  {images
                    .filter((image) => image.requestedProductId === product.id)
                    .map((image) => (
                      <a
                        key={image.id}
                        href={`/api/product-images/${image.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-bold text-brand-gold-strong underline"
                      >
                        عرض الصورة: {image.originalName}
                      </a>
                    ))}
                </div>
              ) : null}
            </article>
          ))}
        </section>

        <aside className="space-y-4">
          <form
            action={assignRequest}
            className="rounded-3xl border border-border bg-white p-5"
          >
            <h2 className="text-lg font-bold">إسناد الطلب</h2>
            <input type="hidden" name="requestId" value={request.id} />
            <select
              name="employeeUserId"
              defaultValue={request.assignedEmployeeUserId ?? ""}
              className="mt-4 h-11 w-full rounded-xl border border-border px-3"
            >
              <option value="">غير مسند إلى موظف</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                </option>
              ))}
            </select>
            <PendingSubmitButton className="mt-3 h-10 w-full rounded-full bg-primary text-sm font-bold text-white">
              حفظ الإسناد
            </PendingSubmitButton>
          </form>

          <form
            action={updateRequestStatus}
            className="rounded-3xl border border-border bg-white p-5"
          >
            <h2 className="text-lg font-bold">تحديث حالة الطلب</h2>
            <input type="hidden" name="requestId" value={request.id} />
            <select
              name="status"
              defaultValue={request.status}
              className="mt-4 h-11 w-full rounded-xl border border-border px-3"
            >
              <option value={request.status}>
                {formatAdminStatus(request.status)}
              </option>
              {request.status === "request_submitted" ? (
                <option value="under_review">
                  {formatAdminStatus("under_review")}
                </option>
              ) : null}
              {[
                "request_submitted",
                "under_review",
                "quotation_prepared",
                "awaiting_customer_approval",
                "quotation_rejected",
                "quotation_clarification",
              ].includes(request.status) ? (
                <option value="cancelled">
                  {formatAdminStatus("cancelled")}
                </option>
              ) : null}
            </select>
            <textarea
              name="note"
              rows={3}
              placeholder="ملاحظة ستظهر للعميل (اختياري)"
              className="mt-3 w-full rounded-xl border border-border px-3 py-3 text-sm"
            />
            <PendingSubmitButton className="mt-3 h-10 w-full rounded-full bg-brand-gold text-sm font-bold text-white">
              حفظ الحالة
            </PendingSubmitButton>
          </form>

          <form
            action={addInternalRequestNote}
            className="rounded-3xl border border-border bg-white p-5"
          >
            <h2 className="text-lg font-bold">ملاحظة داخلية</h2>
            <input type="hidden" name="requestId" value={request.id} />
            <textarea
              name="body"
              required
              minLength={3}
              rows={4}
              aria-label="الملاحظة الداخلية"
              className="mt-4 w-full rounded-xl border border-border px-3 py-3 text-sm"
            />
            <PendingSubmitButton className="mt-3 h-10 w-full rounded-full border border-border text-sm font-bold">
              إضافة ملاحظة خاصة
            </PendingSubmitButton>
          </form>

          <section className="rounded-3xl border border-border bg-white p-5">
            <h2 className="text-lg font-bold">سجل تغيّر الحالة</h2>
            {timeline.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                لا توجد تحديثات مسجلة حتى الآن.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {timeline.map((event) => (
                  <div
                    key={event.id}
                    className="border-r-2 border-brand-gold pr-3"
                  >
                    <p className="text-sm font-bold">
                      {formatAdminStatus(event.newStatus)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatAdminDate(event.createdAt)}
                    </p>
                    {event.note ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {event.note}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-border bg-white p-5">
            <h2 className="text-lg font-bold">الملاحظات الداخلية</h2>
            {notes.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                لا توجد ملاحظات داخلية.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {notes.map((note) => (
                  <p
                    key={note.id}
                    className="rounded-xl bg-surface-subtle p-3 text-sm"
                  >
                    <span className="block leading-7">{note.body}</span>
                    <span className="mt-2 block text-xs text-muted-foreground">
                      {note.authorName ?? "مشرف"} ·{" "}
                      {formatAdminDate(note.createdAt)}
                    </span>
                  </p>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
