"use client";

import { useState } from "react";

type QuotationItemInput = {
  description: string;
  quantity: string;
  unitPriceMinor: string;
  currencyCode: string;
  requestedProductId: string;
};

type InitialQuotationItem = {
  description: string;
  quantity: number;
  unitPriceMinor: number;
  currencyCode: string;
  requestedProductId?: string | null;
};

type RequestedProductOption = {
  id: string;
  name: string;
  quantity: number;
};

export function QuotationItemsEditor({
  initialItems,
  defaultCurrencyCode,
  requestedProducts,
}: {
  initialItems: InitialQuotationItem[];
  defaultCurrencyCode: string;
  requestedProducts: RequestedProductOption[];
}) {
  const [items, setItems] = useState<QuotationItemInput[]>(() =>
    initialItems.length
      ? initialItems.map((item) => ({
          ...item,
          quantity: String(item.quantity),
          unitPriceMinor: String(item.unitPriceMinor),
          requestedProductId: item.requestedProductId ?? "",
        }))
      : [
          {
            description: "",
            quantity: "1",
            unitPriceMinor: "0",
            currencyCode: defaultCurrencyCode,
            requestedProductId: "",
          },
        ],
  );

  function updateItem(
    index: number,
    field: keyof QuotationItemInput,
    value: string,
  ) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  return (
    <fieldset className="mt-5">
      <legend className="text-sm font-bold">بنود عرض السعر</legend>
      <p className="mt-1 text-xs leading-6 text-muted-foreground">
        أدخل سعر الوحدة بأصغر قيمة للعملة: قرش للجنيه أو فلس للدرهم. يجب أن
        تطابق عملة كل بند عملة العرض.
      </p>
      <div className="mt-4 space-y-4">
        {items.map((item, index) => (
          <section
            key={index}
            className="rounded-2xl border border-border bg-card p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold">الصنف {index + 1}</h3>
              <button
                type="button"
                disabled={items.length === 1}
                onClick={() =>
                  setItems((current) =>
                    current.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
                className="rounded-lg px-3 py-1.5 text-sm font-bold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                حذف الصنف
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold sm:col-span-2">
                منتج العميل المرتبط بهذا البند
                <select
                  name="itemRequestedProductId"
                  value={item.requestedProductId}
                  onChange={(event) =>
                    setItems((current) =>
                      current.map((currentItem, itemIndex) => {
                        if (itemIndex !== index) return currentItem;
                        const selected = requestedProducts.find(
                          (product) => product.id === event.target.value,
                        );
                        return {
                          ...currentItem,
                          requestedProductId: event.target.value,
                          ...(selected
                            ? {
                                description: selected.name,
                                quantity: String(selected.quantity),
                              }
                            : {}),
                        };
                      }),
                    )
                  }
                  className="mt-2 h-11 w-full rounded-xl border border-border bg-white px-3"
                >
                  <option value="">بند إضافي غير مرتبط بمنتج محدد</option>
                  {requestedProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} · الكمية {product.quantity}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                وصف الصنف
                <input
                  name="itemDescription"
                  value={item.description}
                  onChange={(event) =>
                    updateItem(index, "description", event.target.value)
                  }
                  minLength={2}
                  maxLength={500}
                  required
                  className="mt-2 h-11 w-full rounded-xl border border-border bg-white px-3"
                />
              </label>
              <label className="text-sm font-semibold">
                الكمية
                <input
                  name="itemQuantity"
                  type="number"
                  min={1}
                  max={99}
                  value={item.quantity}
                  onChange={(event) =>
                    updateItem(index, "quantity", event.target.value)
                  }
                  required
                  className="mt-2 h-11 w-full rounded-xl border border-border bg-white px-3"
                />
              </label>
              <label className="text-sm font-semibold">
                سعر الوحدة (قرش/فلس)
                <input
                  name="itemUnitPriceMinor"
                  type="number"
                  min={0}
                  step={1}
                  value={item.unitPriceMinor}
                  onChange={(event) =>
                    updateItem(index, "unitPriceMinor", event.target.value)
                  }
                  required
                  className="mt-2 h-11 w-full rounded-xl border border-border bg-white px-3"
                />
              </label>
              <label className="text-sm font-semibold">
                عملة الصنف
                <input
                  name="itemCurrencyCode"
                  value={item.currencyCode}
                  onChange={(event) =>
                    updateItem(
                      index,
                      "currencyCode",
                      event.target.value.toUpperCase(),
                    )
                  }
                  pattern="[A-Z]{3}"
                  maxLength={3}
                  required
                  className="mt-2 h-11 w-full rounded-xl border border-border bg-white px-3 uppercase"
                />
              </label>
            </div>
          </section>
        ))}
      </div>
      <button
        type="button"
        disabled={items.length >= 50}
        onClick={() =>
          setItems((current) => [
            ...current,
            {
              description: "",
              quantity: "1",
              unitPriceMinor: "0",
              currencyCode: defaultCurrencyCode,
              requestedProductId: "",
            },
          ])
        }
        className="mt-4 rounded-full border border-border px-4 py-2 text-sm font-bold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
      >
        + إضافة صنف آخر
      </button>
    </fieldset>
  );
}
