import type { Locale } from "./i18n";

const arabicStatusLabels: Record<string, string> = {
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

export function formatStatus(status: string, locale: Locale = "en") {
  if (locale === "ar" && arabicStatusLabels[status]) {
    return arabicStatusLabels[status];
  }

  return status
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
