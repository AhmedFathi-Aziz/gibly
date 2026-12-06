import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { getAuthorizedAdminContext } from "@/lib/auth/authorize";
import { connection } from "next/server";
import {
  orderItems,
  orderDocuments,
  orderStatusEvents,
  orders,
  payments,
  productRequests,
  quotations,
  shipmentTrackingEvents,
  shipments,
  users,
} from "@/lib/db/schema";
import { formatMinorAmount } from "@/lib/money";
import {
  getNextOrderStatuses,
  isOrderStatus,
  isShipmentStatus,
} from "@/lib/orders/status";
import {
  formatAdminCountry,
  formatAdminDate,
  formatAdminStatus,
} from "@/lib/admin/format";
import {
  recordPayment,
  reviewPaymentProof,
  updateOrderStatus,
  updatePurchasing,
  updateShipment,
} from "./actions";
import { PendingSubmitButton } from "@/components/ui/pending-submit-button";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const { db } = await getAuthorizedAdminContext([
    "orders.manage",
    "shipments.manage",
    "payments.manage",
  ]);
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);
  if (!order) {
    return (
      <div>
        <h1 className="text-2xl font-bold">الطلب الشرائي غير موجود</h1>
        <Link
          href="/admin/orders"
          className="mt-3 inline-block text-brand-gold-strong"
        >
          العودة إلى الطلبات الشرائية
        </Link>
      </div>
    );
  }
  const [
    items,
    customerPayments,
    paymentProofDocuments,
    shipmentRows,
    orderDetailRows,
    statusEvents,
  ] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    db.select().from(payments).where(eq(payments.orderId, order.id)),
    db
      .select()
      .from(orderDocuments)
      .where(
        and(
          eq(orderDocuments.orderId, order.id),
          eq(orderDocuments.documentType, "payment_proof"),
        ),
      ),
    db.select().from(shipments).where(eq(shipments.orderId, order.id)).limit(1),
    db
      .select({
        customerName: users.name,
        customerEmail: users.email,
        originCountryCode: productRequests.originCountryCode,
        destinationCountryCode: productRequests.destinationCountryCode,
        totalMinor: quotations.totalMinor,
        currencyCode: quotations.currencyCode,
      })
      .from(orders)
      .innerJoin(users, eq(users.id, orders.customerUserId))
      .innerJoin(productRequests, eq(productRequests.id, orders.requestId))
      .innerJoin(quotations, eq(quotations.id, orders.quotationId))
      .where(eq(orders.id, order.id))
      .limit(1),
    db
      .select()
      .from(orderStatusEvents)
      .where(eq(orderStatusEvents.orderId, order.id))
      .orderBy(desc(orderStatusEvents.createdAt)),
  ]);
  const shipment = shipmentRows[0];
  const orderDetails = orderDetailRows[0];
  const trackingEvents = shipment
    ? await db
        .select()
        .from(shipmentTrackingEvents)
        .where(eq(shipmentTrackingEvents.shipmentId, shipment.id))
        .orderBy(desc(shipmentTrackingEvents.eventAt))
    : [];
  const availableShipmentStatuses = isOrderStatus(order.status)
    ? Array.from(
        new Set([
          ...(isShipmentStatus(order.status) ? [order.status] : []),
          ...getNextOrderStatuses(order.status).filter(isShipmentStatus),
        ]),
      )
    : [];
  const canManageShipment = availableShipmentStatuses.length > 0;
  const canManageOrderStatus = [
    "awaiting_payment",
    "purchasing",
    "purchased",
  ].includes(order.status);

  return (
    <div>
      <Link
        href="/admin/orders"
        className="text-sm font-bold text-brand-gold-strong"
      >
        ← الطلبات الشرائية
      </Link>
      <div className="mt-5 flex items-center justify-between">
        <h1 className="text-4xl font-semibold tracking-[-0.035em]">
          طلب شراء {order.id.slice(0, 8)}
        </h1>
        <span className="rounded-full bg-brand-gold-soft px-3 py-1.5 text-xs font-bold text-brand-gold-strong">
          {formatAdminStatus(
            order.customerReceivedAt ? "received" : order.status,
          )}
        </span>
      </div>
      {order.status === "awaiting_payment" ? (
        <div className="mt-4 rounded-2xl border border-brand-gold bg-brand-gold-soft p-4 text-sm">
          <p className="font-bold">وافق العميل على عرض السعر.</p>
          <p className="mt-1">
            الطلب بانتظار الدفع؛ ابدأ الشراء بعد تأكيد كامل قيمة العرض.
          </p>
        </div>
      ) : null}

      <section className="mt-6 grid gap-4 rounded-2xl border border-border bg-white p-5 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <p className="text-xs text-muted-foreground">العميل</p>
          <p className="mt-1 font-bold">{orderDetails?.customerName ?? "—"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {orderDetails?.customerEmail ?? "—"}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">مسار الشحن</p>
          <p className="mt-1 font-bold">
            {orderDetails
              ? `${formatAdminCountry(orderDetails.originCountryCode)} → ${formatAdminCountry(orderDetails.destinationCountryCode)}`
              : "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            الطلب {order.requestId.slice(0, 8)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">قيمة عرض السعر</p>
          <p className="mt-1 font-bold">
            {orderDetails
              ? formatMinorAmount(
                  orderDetails.totalMinor,
                  orderDetails.currencyCode,
                )
              : "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            عرض {order.quotationId.slice(0, 8)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">تاريخ إنشاء الطلب</p>
          <p className="mt-1 font-bold">{formatAdminDate(order.createdAt)}</p>
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {canManageOrderStatus ? (
          <form
            action={updateOrderStatus}
            className="rounded-3xl border border-border bg-white p-6"
          >
            <h2 className="text-xl font-bold">تحديث حالة الطلب</h2>
            <input type="hidden" name="orderId" value={order.id} />
            <select
              name="status"
              defaultValue={order.status}
              className="mt-4 h-11 w-full rounded-xl border border-border px-3"
            >
              {Array.from(
                new Set([
                  order.status,
                  ...(isOrderStatus(order.status)
                    ? getNextOrderStatuses(order.status).filter(
                        (status) => !isShipmentStatus(status),
                      )
                    : []),
                ]),
              ).map((status) => (
                <option key={status} value={status}>
                  {formatAdminStatus(status)}
                </option>
              ))}
            </select>
            <textarea
              name="note"
              rows={3}
              placeholder="ملاحظة عن تحديث الحالة (اختياري)"
              className="mt-3 w-full rounded-xl border border-border px-3 py-3 text-sm"
            />
            <PendingSubmitButton className="mt-4 h-10 rounded-full bg-primary px-5 text-sm font-bold text-white">
              حفظ الحالة
            </PendingSubmitButton>
          </form>
        ) : null}

        {order.status === "awaiting_payment" ? (
          <form
            action={recordPayment}
            className="rounded-3xl border border-border bg-white p-6"
          >
            <h2 className="text-xl font-bold">تسجيل دفعة</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              سجّل الدفعة بعد استلامها خارج التطبيق. تأكيد كامل قيمة العرض ينقل
              الطلب تلقائيًا إلى مرحلة الشراء.
            </p>
            <input type="hidden" name="orderId" value={order.id} />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                name="amountMinor"
                type="number"
                min={1}
                required
                placeholder="المبلغ بالقرش/الفلس"
                aria-label="المبلغ بالقرش أو الفلس"
                className="h-11 rounded-xl border border-border px-3"
              />
              <input
                name="currencyCode"
                defaultValue={orderDetails?.currencyCode ?? "EGP"}
                pattern="[A-Z]{3}"
                required
                aria-label="رمز العملة"
                placeholder="رمز العملة، مثل EGP"
                className="h-11 rounded-xl border border-border px-3 uppercase"
              />
              <select
                name="status"
                defaultValue="confirmed"
                className="h-11 rounded-xl border border-border px-3"
              >
                <option value="pending">{formatAdminStatus("pending")}</option>
                <option value="failed">{formatAdminStatus("failed")}</option>
                <option value="confirmed">
                  {formatAdminStatus("confirmed")}
                </option>
              </select>
              <input
                name="provider"
                placeholder="مزود الدفع"
                aria-label="مزود الدفع"
                className="h-11 rounded-xl border border-border px-3"
              />
              <input
                name="providerReference"
                placeholder="رقم مرجع الدفع"
                aria-label="رقم مرجع الدفع"
                className="h-11 rounded-xl border border-border px-3 sm:col-span-2"
              />
            </div>
            <PendingSubmitButton className="mt-4 h-10 rounded-full bg-brand-gold px-5 text-sm font-bold text-white">
              تسجيل الدفعة
            </PendingSubmitButton>
          </form>
        ) : null}

        {canManageShipment ? (
          <form
            action={updateShipment}
            className="rounded-3xl border border-border bg-white p-6"
          >
            <h2 className="text-xl font-bold">الشحن والتتبع</h2>
            <input type="hidden" name="orderId" value={order.id} />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                name="providerName"
                required
                defaultValue={shipment?.providerName ?? ""}
                placeholder="شركة الشحن"
                aria-label="شركة الشحن"
                className="h-11 rounded-xl border border-border px-3"
              />
              <input
                name="trackingNumber"
                required
                defaultValue={shipment?.trackingNumber ?? ""}
                placeholder="رقم التتبع"
                aria-label="رقم التتبع"
                className="h-11 rounded-xl border border-border px-3"
              />
              <select
                name="status"
                defaultValue={
                  shipment?.status &&
                  isShipmentStatus(shipment.status) &&
                  availableShipmentStatuses.includes(shipment.status)
                    ? shipment.status
                    : availableShipmentStatuses[0]
                }
                className="h-11 rounded-xl border border-border px-3"
              >
                {availableShipmentStatuses.map((status) => (
                  <option key={status} value={status}>
                    {formatAdminStatus(status)}
                  </option>
                ))}
              </select>
              <input
                name="location"
                placeholder="الموقع الحالي"
                aria-label="الموقع الحالي"
                className="h-11 rounded-xl border border-border px-3"
              />
            </div>
            <textarea
              name="description"
              required
              minLength={3}
              rows={3}
              placeholder="تحديث الشحنة الذي سيظهر للعميل"
              aria-label="تحديث الشحنة الذي سيظهر للعميل"
              className="mt-3 w-full rounded-xl border border-border px-3 py-3 text-sm"
            />
            <label className="mt-3 flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" name="customerVisible" defaultChecked />
              إظهار التحديث للعميل
            </label>
            <PendingSubmitButton className="mt-4 h-10 rounded-full bg-primary px-5 text-sm font-bold text-white">
              حفظ تحديث الشحن
            </PendingSubmitButton>
          </form>
        ) : null}

        <section className="rounded-3xl border border-border bg-white p-6">
          <h2 className="text-xl font-bold">تكاليف الشراء والمدفوعات</h2>
          <div className="mt-5 space-y-4">
            {items.map((item) => (
              <form
                key={item.id}
                action={updatePurchasing}
                className="rounded-xl border border-border p-4"
              >
                <input type="hidden" name="orderId" value={order.id} />
                <input type="hidden" name="itemId" value={item.id} />
                <p className="text-sm font-bold">{item.description}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <label className="text-xs font-semibold">
                    تكلفة الوحدة (قرش/فلس)
                    <input
                      name="purchaseUnitCostMinor"
                      type="number"
                      min={0}
                      defaultValue={item.purchaseUnitCostMinor ?? ""}
                      className="mt-1 h-10 w-full rounded-xl border border-border px-3"
                    />
                  </label>
                  <label className="text-xs font-semibold">
                    رمز العملة
                    <input
                      name="purchaseCurrencyCode"
                      pattern="[A-Z]{3}"
                      defaultValue={item.purchaseCurrencyCode ?? "AED"}
                      className="mt-1 h-10 w-full rounded-xl border border-border px-3 uppercase"
                    />
                  </label>
                </div>
                <label className="mt-3 block text-xs font-semibold">
                  رفع فاتورة الشراء (اختياري)
                  <input
                    type="file"
                    name="invoiceFile"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    className="mt-1 block w-full text-xs"
                  />
                </label>
                <PendingSubmitButton className="mt-3 h-9 rounded-full border border-border px-4 text-xs font-bold">
                  حفظ التكلفة
                </PendingSubmitButton>
              </form>
            ))}
          </div>
          <div className="mt-6 border-t border-border pt-5">
            <h3 className="font-bold">المدفوعات المسجلة</h3>
            {customerPayments.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                لا توجد دفعات مسجلة لهذا الطلب.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {customerPayments.map((payment) => (
                  <article
                    key={payment.id}
                    className="rounded-xl bg-surface-subtle p-3 text-sm"
                  >
                    <p className="font-bold">
                      {formatMinorAmount(
                        payment.amountMinor,
                        payment.currencyCode,
                      )}{" "}
                      · {formatAdminStatus(payment.status)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {payment.provider ?? "مزود غير محدد"}
                      {payment.providerReference
                        ? ` · ${payment.providerReference}`
                        : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatAdminDate(payment.createdAt)}
                    </p>
                    {(() => {
                      const proof = paymentProofDocuments.find(
                        (document) => document.paymentId === payment.id,
                      );
                      if (!proof) return null;
                      return (
                        <div className="mt-3 border-t border-border pt-3">
                          <a
                            href={`/api/admin/payment-proofs/${proof.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold text-brand-gold-strong underline"
                          >
                            عرض إثبات التحويل · {proof.originalName}
                          </a>
                          {payment.status === "pending" ? (
                            <div className="mt-3 flex flex-wrap gap-2">
                              <form action={reviewPaymentProof}>
                                <input
                                  type="hidden"
                                  name="orderId"
                                  value={order.id}
                                />
                                <input
                                  type="hidden"
                                  name="paymentId"
                                  value={payment.id}
                                />
                                <input
                                  type="hidden"
                                  name="decision"
                                  value="confirmed"
                                />
                                <PendingSubmitButton className="h-9 rounded-full bg-green-700 px-4 text-xs font-bold text-white">
                                  تأكيد الدفع
                                </PendingSubmitButton>
                              </form>
                              <form action={reviewPaymentProof}>
                                <input
                                  type="hidden"
                                  name="orderId"
                                  value={order.id}
                                />
                                <input
                                  type="hidden"
                                  name="paymentId"
                                  value={payment.id}
                                />
                                <input
                                  type="hidden"
                                  name="decision"
                                  value="failed"
                                />
                                <PendingSubmitButton className="h-9 rounded-full border border-red-300 px-4 text-xs font-bold text-red-700">
                                  رفض الإثبات
                                </PendingSubmitButton>
                              </form>
                            </div>
                          ) : null}
                        </div>
                      );
                    })()}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-white p-6">
          <h2 className="text-xl font-bold">سجل تغيّر حالة الطلب</h2>
          {statusEvents.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              لا توجد تحديثات مسجلة حتى الآن.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {statusEvents.map((event) => (
                <article
                  key={event.id}
                  className="border-r-2 border-brand-gold pr-4"
                >
                  <p className="font-bold">
                    {formatAdminStatus(event.newStatus)}
                  </p>
                  {event.note ? (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {event.note}
                    </p>
                  ) : null}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatAdminDate(event.createdAt)}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {shipment ? (
          <section className="rounded-3xl border border-border bg-white p-6">
            <h2 className="text-xl font-bold">سجل تحديثات الشحنة</h2>
            {trackingEvents.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                لا توجد تحديثات تتبع مسجلة.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {trackingEvents.map((event) => (
                  <article
                    key={event.id}
                    className="border-r-2 border-brand-gold pr-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold">
                        {formatAdminStatus(event.status)}
                      </p>
                      <span className="rounded-full bg-surface-subtle px-2 py-1 text-xs text-foreground">
                        {event.customerVisible ? "ظاهر للعميل" : "داخلي فقط"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {event.description}
                    </p>
                    {event.location ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        الموقع: {event.location}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatAdminDate(event.eventAt)}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}
