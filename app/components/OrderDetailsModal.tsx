"use client";

import { FileText, MapPin, X } from "lucide-react";

type Order = {
  id: string | number;
  created_at: string;
  total_amount: number;
  status?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_address?: string | null;
  remarks?: string | null;
  purchase_order?: string | null;
  uploaded_files?: unknown;
};

type OrderItem = {
  product_id: string | number;
  quantity: number;
  price: number;
  product_name: string;
  variation?: string | null;
  country?: string | null;
  country_ch?: string | null;
  weight?: string | null;
};

type Props = {
  order: Order;
  items: OrderItem[];
  onClose: () => void;
};

type Attachment = {
  name: string;
  url?: string;
};

function parseAttachments(value: unknown): Attachment[] {
  if (!value) return [];

  let parsed = value;
  if (typeof parsed === "string") {
    const rawText = parsed;

    try {
      parsed = JSON.parse(rawText);
    } catch {
      return [{ name: rawText }];
    }
  }

  if (!Array.isArray(parsed)) return [];

  return parsed.map<Attachment>((file, index) => {
    if (typeof file === "string") {
      return {
        name: file.split("/").pop() || `Attachment ${index + 1}`,
        url: file.startsWith("http") ? file : undefined,
      };
    }

    const record = file as Record<string, unknown>;
    const url = String(record.url ?? record.publicUrl ?? record.signedUrl ?? "");
    const rawName = record.name ?? record.fileName;
    const fallbackName = url.split("/").pop() || `Attachment ${index + 1}`;

    return {
      name: typeof rawName === "string" && rawName.trim() ? rawName : fallbackName,
      url: url || undefined,
    };
  });
}

export default function OrderDetailsModal({ order, items, onClose }: Props) {
  const attachments = parseAttachments(order.uploaded_files);

  return (
    <div
      aria-labelledby="order-details-title"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b bg-white p-5">
          <div>
            <h2 id="order-details-title" className="text-xl font-semibold text-gray-900">
              Order #{order.id}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {new Date(order.created_at).toLocaleString("en-SG", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
          <button
            aria-label="Close order details"
            className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
            type="button"
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-5">
          <section className="grid gap-4 rounded-lg bg-gray-50 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Customer</p>
              <p className="mt-1 text-sm font-medium text-gray-900">{order.customer_name || "Not provided"}</p>
              <p className="text-sm text-gray-600">{order.customer_phone || "No phone number"}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Order status</p>
              <p className="mt-1 text-sm font-medium capitalize text-gray-900">{order.status || "Unknown"}</p>
            </div>
          </section>

          <section>
            <h3 className="flex items-center text-sm font-semibold text-gray-900">
              <MapPin className="mr-2 h-4 w-4 text-blue-600" />
              Delivery location
            </h3>
            <p className="mt-2 whitespace-pre-wrap rounded-lg border p-3 text-sm text-gray-700">
              {order.customer_address || "No delivery address was recorded for this order."}
            </p>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Payment terms</p>
              <p className="mt-1 text-sm text-gray-900">Not recorded</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Purchase order</p>
              <p className="mt-1 break-words text-sm text-gray-900">{order.purchase_order || "Not provided"}</p>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-gray-900">Items</h3>
            <div className="mt-2 divide-y rounded-lg border">
              {items.map((item, index) => {
                const options = [
                  item.variation ? `Variation: ${item.variation}` : null,
                  item.country || item.country_ch ? `Country: ${item.country || item.country_ch}` : null,
                  item.weight ? `Weight: ${item.weight}` : null,
                ].filter(Boolean).join(" · ");

                return (
                  <div key={`${item.product_id}-${index}`} className="flex justify-between gap-4 p-3 text-sm">
                    <div>
                      <p className="font-medium text-gray-900">{item.product_name} × {item.quantity}</p>
                      {options && <p className="mt-1 text-xs text-gray-500">{options}</p>}
                      <p className="mt-1 text-xs text-gray-500">${Number(item.price || 0).toFixed(2)} each</p>
                    </div>
                    <p className="shrink-0 font-medium text-gray-900">
                      ${(Number(item.price || 0) * Number(item.quantity || 0)).toFixed(2)}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex justify-between text-base font-semibold text-gray-900">
              <span>Total</span>
              <span>${Number(order.total_amount || 0).toFixed(2)}</span>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-gray-900">Remarks</h3>
            <p className="mt-2 whitespace-pre-wrap rounded-lg border p-3 text-sm text-gray-700">
              {order.remarks || "No remarks."}
            </p>
          </section>

          <section>
            <h3 className="flex items-center text-sm font-semibold text-gray-900">
              <FileText className="mr-2 h-4 w-4 text-blue-600" />
              Attachments
            </h3>
            {attachments.length > 0 ? (
              <div className="mt-2 space-y-2">
                {attachments.map((file, index) =>
                  file.url ? (
                    <a
                      key={`${file.name}-${index}`}
                      className="block break-all rounded-lg border p-3 text-sm text-blue-600 hover:bg-blue-50 hover:underline"
                      href={file.url}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {file.name}
                    </a>
                  ) : (
                    <p key={`${file.name}-${index}`} className="break-all rounded-lg border p-3 text-sm text-gray-700">
                      {file.name}
                    </p>
                  )
                )}
              </div>
            ) : (
              <p className="mt-2 text-sm text-gray-500">No attachments.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
