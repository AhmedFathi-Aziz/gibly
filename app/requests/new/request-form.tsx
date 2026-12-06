"use client";

import { useState } from "react";
import { createProductRequest } from "./actions";

type Category = {
  id: string;
  nameEn: string;
  nameAr: string;
};

type ProductDraft = {
  name: string;
  productUrl: string;
  description: string;
  categoryId: string;
  quantity: number;
  preferredSize: string;
  preferredColor: string;
  variations: string;
  additionalNotes: string;
};

const emptyProduct = (): ProductDraft => ({
  name: "",
  productUrl: "",
  description: "",
  categoryId: "",
  quantity: 1,
  preferredSize: "",
  preferredColor: "",
  variations: "",
  additionalNotes: "",
});

export function RequestForm({
  categories,
  locale,
  initialProductUrl = "",
}: {
  categories: Category[];
  locale: "ar" | "en";
  initialProductUrl?: string;
}) {
  const [products, setProducts] = useState<ProductDraft[]>(() => [
    { ...emptyProduct(), productUrl: initialProductUrl },
  ]);
  const [pending, setPending] = useState(false);
  const isArabic = locale === "ar";

  function updateProduct(
    index: number,
    field: keyof ProductDraft,
    value: string | number,
  ) {
    setProducts((current) =>
      current.map((product, productIndex) =>
        productIndex === index ? { ...product, [field]: value } : product,
      ),
    );
  }

  function validateRoute(event: React.FormEvent<HTMLFormElement>) {
    const form = new FormData(event.currentTarget);
    const origin = String(form.get("originCountryCode") ?? "");
    const destination = String(form.get("destinationCountryCode") ?? "");
    if (
      origin === destination ||
      !(
        (origin === "EG" && destination === "AE") ||
        (origin === "AE" && destination === "EG")
      )
    ) {
      event.preventDefault();
      window.alert(
        "يرجى اختيار اتجاه صحيح: مصر إلى الإمارات أو الإمارات إلى مصر.",
      );
    }
  }

  return (
    <form
      action={createProductRequest}
      onSubmit={(event) => {
        validateRoute(event);
        if (event.defaultPrevented) return;
        setPending(true);
      }}
      className="space-y-6"
    >
      <input type="hidden" name="products" value={JSON.stringify(products)} />
      <section className="rounded-3xl border border-border bg-white p-6">
        <h2 className="text-xl font-bold">
          {isArabic ? "مسار الشراء" : "Shopping route"}
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold" htmlFor="originCountryCode">
            {isArabic ? "بلد المنشأ" : "Origin country"}
            <select
              id="originCountryCode"
              name="originCountryCode"
              required
              defaultValue="EG"
              className="mt-2 h-11 w-full rounded-xl border border-border px-3"
            >
              <option value="EG">مصر</option>
              <option value="AE">الإمارات العربية المتحدة</option>
            </select>
          </label>
          <label
            className="text-sm font-semibold"
            htmlFor="destinationCountryCode"
          >
            {isArabic ? "بلد الوجهة" : "Destination country"}
            <select
              id="destinationCountryCode"
              name="destinationCountryCode"
              required
              defaultValue="AE"
              className="mt-2 h-11 w-full rounded-xl border border-border px-3"
            >
              <option value="EG">مصر</option>
              <option value="AE">الإمارات العربية المتحدة</option>
            </select>
          </label>
        </div>
        <label
          className="mt-5 block text-sm font-semibold"
          htmlFor="customerNotes"
        >
          {isArabic ? "ملاحظات إضافية" : "Additional notes"}
          <textarea
            id="customerNotes"
            name="customerNotes"
            rows={3}
            className="mt-2 w-full rounded-xl border border-border px-3 py-3"
            placeholder={
              isArabic
                ? "أي تفضيلات أو تعليمات عامة"
                : "Any overall preferences or instructions"
            }
          />
        </label>
      </section>

      {products.map((product, index) => (
        <section
          key={index}
          className="rounded-3xl border border-border bg-white p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">
              {isArabic ? `المنتج ${index + 1}` : `Product ${index + 1}`}
            </h2>
            {products.length > 1 ? (
              <button
                type="button"
                onClick={() =>
                  setProducts((current) =>
                    current.filter((_, productIndex) => productIndex !== index),
                  )
                }
                className="text-sm font-bold text-red-700"
              >
                {isArabic ? "إزالة" : "Remove"}
              </button>
            ) : null}
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-sm font-semibold">
              {isArabic ? "اسم المنتج" : "Product name"}
              <input
                value={product.name}
                onChange={(event) =>
                  updateProduct(index, "name", event.target.value)
                }
                required
                minLength={2}
                className="mt-2 h-11 w-full rounded-xl border border-border px-3"
              />
            </label>
            <label className="text-sm font-semibold">
              {isArabic ? "رابط المنتج" : "Product URL"}
              <input
                type="url"
                value={product.productUrl}
                onChange={(event) =>
                  updateProduct(index, "productUrl", event.target.value)
                }
                className="mt-2 h-11 w-full rounded-xl border border-border px-3"
              />
            </label>
            <label className="text-sm font-semibold md:col-span-2">
              {isArabic ? "الوصف" : "Description"}
              <textarea
                value={product.description}
                onChange={(event) =>
                  updateProduct(index, "description", event.target.value)
                }
                required
                minLength={10}
                rows={3}
                className="mt-2 w-full rounded-xl border border-border px-3 py-3"
              />
            </label>
            <label className="text-sm font-semibold">
              {isArabic ? "الفئة" : "Category"}
              <select
                value={product.categoryId}
                onChange={(event) =>
                  updateProduct(index, "categoryId", event.target.value)
                }
                className="mt-2 h-11 w-full rounded-xl border border-border px-3"
              >
                <option value="">
                  {isArabic ? "اختر فئة" : "Select a category"}
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {isArabic ? category.nameAr : category.nameEn}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold">
              {isArabic ? "الكمية" : "Quantity"}
              <input
                type="number"
                min={1}
                max={99}
                value={product.quantity}
                onChange={(event) =>
                  updateProduct(index, "quantity", Number(event.target.value))
                }
                required
                className="mt-2 h-11 w-full rounded-xl border border-border px-3"
              />
            </label>
            <label className="text-sm font-semibold">
              {isArabic ? "المقاس المفضل" : "Preferred size"}
              <input
                value={product.preferredSize}
                onChange={(event) =>
                  updateProduct(index, "preferredSize", event.target.value)
                }
                className="mt-2 h-11 w-full rounded-xl border border-border px-3"
              />
            </label>
            <label className="text-sm font-semibold">
              {isArabic ? "اللون المفضل" : "Preferred color"}
              <input
                value={product.preferredColor}
                onChange={(event) =>
                  updateProduct(index, "preferredColor", event.target.value)
                }
                className="mt-2 h-11 w-full rounded-xl border border-border px-3"
              />
            </label>
            <label className="text-sm font-semibold">
              {isArabic ? "الاختلافات" : "Variations"}
              <input
                value={product.variations}
                onChange={(event) =>
                  updateProduct(index, "variations", event.target.value)
                }
                className="mt-2 h-11 w-full rounded-xl border border-border px-3"
              />
            </label>
            <label className="text-sm font-semibold">
              {isArabic ? "ملاحظات المنتج" : "Product notes"}
              <input
                value={product.additionalNotes}
                onChange={(event) =>
                  updateProduct(index, "additionalNotes", event.target.value)
                }
                className="mt-2 h-11 w-full rounded-xl border border-border px-3"
              />
            </label>
            <label className="text-sm font-semibold md:col-span-2">
              {isArabic
                ? "صور المنتج (JPG أو PNG أو WebP بحد أقصى 5 ميجابايت للصورة و20 ميجابايت للطلب)"
                : "Product images (JPG, PNG, or WebP; 5 MB each, 20 MB per request)"}
              <input
                type="file"
                name={`productImage_${index}`}
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="mt-2 block w-full text-sm"
              />
            </label>
          </div>
        </section>
      ))}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => setProducts((current) => [...current, emptyProduct()])}
          className="h-11 rounded-full border border-border px-5 text-sm font-bold"
        >
          {isArabic ? "إضافة منتج آخر" : "Add another product"}
        </button>
        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-full bg-brand-gold px-6 text-sm font-bold text-foreground disabled:opacity-60"
        >
          {pending
            ? isArabic
              ? "جارٍ الإرسال..."
              : "Submitting..."
            : isArabic
              ? "إرسال الطلب"
              : "Submit request"}
        </button>
      </div>
    </form>
  );
}
