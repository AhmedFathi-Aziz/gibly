const statusLabels: Record<string, string> = {
  request_submitted: "تم استلام الطلب",
  under_review: "قيد المراجعة",
  quotation_prepared: "تم إعداد عرض السعر",
  awaiting_customer_approval: "بانتظار موافقة العميل",
  draft: "مسودة",
  sent: "تم الإرسال",
  accepted: "مقبول",
  rejected: "مرفوض",
  expired: "منتهي الصلاحية",
  clarification_requested: "طلب استيضاح",
  quotation_clarification: "استفسار بانتظار الإدارة",
  quotation_rejected: "رفض العميل عرض السعر",
  awaiting_payment: "بانتظار الدفع",
  purchasing: "جارٍ الشراء",
  purchased: "تم الشراء",
  preparing_shipment: "جارٍ تجهيز الشحنة",
  shipped: "تم الشحن",
  in_transit: "في الطريق",
  customs_clearance: "قيد التخليص الجمركي",
  out_for_delivery: "خرج للتوصيل",
  delivered: "تم التسليم",
  received: "تم تأكيد الاستلام",
  cancelled: "ملغي",
  active: "نشط",
  suspended: "موقوف",
  pending: "قيد الانتظار",
  confirmed: "مؤكد",
  failed: "فشل",
  requested: "مطلوب",
  refunded: "تم رد المبلغ",
};

const roleLabels: Record<string, string> = {
  customer_support: "دعم العملاء",
  purchasing: "المشتريات",
  operations: "العمليات",
  finance: "المالية",
  administrator: "مدير النظام",
  super_admin: "مدير عام",
};

export function formatAdminStatus(status: string) {
  return statusLabels[status] ?? `حالة غير معروفة (${status})`;
}

export function formatAdminRole(roleId: string) {
  return roleLabels[roleId] ?? `دور غير معروف (${roleId})`;
}

export function formatAdminCountry(countryCode: string) {
  const countryNames: Record<string, string> = {
    EG: "مصر",
    AE: "الإمارات",
  };
  return countryNames[countryCode] ?? countryCode;
}

export function formatAdminDate(value: Date | number) {
  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value instanceof Date ? value : new Date(value));
}

export function formatAdminNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatAdminRevisionReason(reason: string) {
  const reasonLabels: Record<string, string> = {
    "Initial revision": "إنشاء العرض لأول مرة",
    "Administrator revision": "تعديل من الإدارة",
  };
  return reasonLabels[reason] ?? reason;
}
