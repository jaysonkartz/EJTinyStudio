"use client";

import { useRef, useState } from "react";
import { Download, FileText, Loader2, MapPin, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLanguage } from "@/app/context/LanguageContext";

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
  product_name_ch?: string | null;
  variation?: string | null;
  variation_ch?: string | null;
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
    const url = String(
      record.url ?? record.publicUrl ?? record.signedUrl ?? "",
    );
    const rawName = record.name ?? record.fileName;
    const fallbackName = url.split("/").pop() || `Attachment ${index + 1}`;

    return {
      name:
        typeof rawName === "string" && rawName.trim() ? rawName : fallbackName,
      url: url || undefined,
    };
  });
}

export default function OrderDetailsModal({ order, items, onClose }: Props) {
  const attachments = parseAttachments(order.uploaded_files);
  const t = useTranslations("OrderDetails");
  const statusT = useTranslations("OrderHistory.status");
  const historyT = useTranslations("OrderHistory");
  const { isEnglish } = useLanguage();
  const pdfContentRef = useRef<HTMLDivElement>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    const content = pdfContentRef.current;
    if (!content || isDownloadingPdf) return;

    setIsDownloadingPdf(true);

    try {
      const { default: html2canvas } = await import("html2canvas");
      const { jsPDF } = await import("jspdf");
      const canvas = await html2canvas(content, {
        backgroundColor: "#ffffff",
        scale: 2,
        useCORS: true,
        logging: false,
        width: content.scrollWidth,
        height: content.scrollHeight,
        windowWidth: Math.max(760, content.scrollWidth),
        windowHeight: content.scrollHeight,
        onclone: (clonedDocument) => {
          const clonedContent = clonedDocument.querySelector<HTMLElement>(
            '[data-sales-order-pdf="true"]',
          );

          if (clonedContent) {
            clonedContent.style.height = "auto";
            clonedContent.style.maxHeight = "none";
            clonedContent.style.overflow = "visible";
          }

          clonedDocument
            .querySelectorAll<HTMLElement>("[data-pdf-sticky]")
            .forEach((element) => {
              element.style.position = "static";
            });
        },
      });

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const margin = 12;
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imageWidth = pageWidth - margin * 2;
      const imageHeight = pageHeight - margin * 2;
      const sliceHeight = Math.floor(
        (canvas.width * imageHeight) / imageWidth,
      );

      for (let offset = 0, page = 0; offset < canvas.height; page += 1) {
        const currentSliceHeight = Math.min(
          sliceHeight,
          canvas.height - offset,
        );
        const pageCanvas = document.createElement("canvas");
        pageCanvas.width = canvas.width;
        pageCanvas.height = currentSliceHeight;

        const pageContext = pageCanvas.getContext("2d");
        if (!pageContext) throw new Error("Unable to prepare PDF page");

        pageContext.fillStyle = "#ffffff";
        pageContext.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        pageContext.drawImage(
          canvas,
          0,
          offset,
          canvas.width,
          currentSliceHeight,
          0,
          0,
          canvas.width,
          currentSliceHeight,
        );

        if (page > 0) pdf.addPage();

        const renderedHeight =
          (currentSliceHeight * imageWidth) / canvas.width;
        pdf.addImage(
          pageCanvas.toDataURL("image/jpeg", 0.95),
          "JPEG",
          margin,
          margin,
          imageWidth,
          renderedHeight,
          undefined,
          "FAST",
        );

        offset += currentSliceHeight;
      }

      pdf.save(`sales-order-${order.id}.pdf`);
    } catch (error) {
      console.error("Failed to create sales-order PDF:", error);
      window.alert(t("pdfFailed"));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const status = String(order.status || "").toLowerCase();
  const statusLabel = (() => {
    switch (status) {
      case "pending":
        return statusT("pending");
      case "completed":
        return statusT("completed");
      case "cancelled":
        return statusT("cancelled");
      case "processing":
        return statusT("processing");
      case "shipped":
        return statusT("shipped");
      case "paid":
        return statusT("paid");
      default:
        return statusT("unknown");
    }
  })();

  return (
    <div
      aria-labelledby="order-details-title"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-0 sm:p-4"
      role="dialog"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={pdfContentRef}
        data-sales-order-pdf="true"
        className="h-full w-full overflow-y-auto bg-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-2xl sm:rounded-xl"
      >
        <div
          className="sticky top-0 z-10 flex items-start justify-between border-b bg-white p-5"
          data-pdf-sticky
        >
          <div>
            <h2
              id="order-details-title"
              className="text-xl font-semibold text-gray-900"
            >
              {t("order", { id: order.id })}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {new Date(order.created_at).toLocaleString(
                isEnglish ? "en-SG" : "zh-SG",
                {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                },
              )}
            </p>
          </div>
          <div
            className="flex items-center gap-2"
            data-html2canvas-ignore="true"
          >
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isDownloadingPdf}
              onClick={handleDownloadPdf}
            >
              {isDownloadingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">
                {isDownloadingPdf ? t("downloadingPdf") : t("downloadPdf")}
              </span>
            </button>

            <button
              aria-label={t("close")}
              className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              type="button"
              onClick={onClose}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-6 p-5">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
            {t("salesOrderNotice")}
          </div>

          <section className="grid gap-4 rounded-lg bg-gray-50 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t("customer")}
              </p>
              <p className="mt-1 text-sm font-medium text-gray-900">
                {order.customer_name || t("notProvided")}
              </p>
              <p className="text-sm text-gray-600">
                {order.customer_phone || t("noPhone")}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t("status")}
              </p>
              <p className="mt-1 text-sm font-medium text-gray-900">
                {statusLabel}
              </p>
            </div>
          </section>

          <section>
            <h3 className="flex items-center text-sm font-semibold text-gray-900">
              <MapPin className="mr-2 h-4 w-4 text-blue-600" />
              {t("delivery")}
            </h3>
            <p className="mt-2 whitespace-pre-wrap rounded-lg border p-3 text-sm text-gray-700">
              {order.customer_address || t("noAddress")}
            </p>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t("paymentTerms")}
              </p>
              <p className="mt-1 text-sm text-gray-900">{t("notRecorded")}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                {t("purchaseOrder")}
              </p>
              <p className="mt-1 break-words text-sm text-gray-900">
                {order.purchase_order || t("notProvided")}
              </p>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-gray-900">
              {t("items")}
            </h3>
            <div className="mt-2 divide-y rounded-lg border">
              {items.map((item, index) => {
                const variation =
                  (isEnglish ? item.variation : item.variation_ch) ||
                  item.variation;
                const country =
                  (isEnglish ? item.country : item.country_ch) || item.country;
                const options = [
                  variation ? `${historyT("variation")}: ${variation}` : null,
                  country ? `${historyT("country")}: ${country}` : null,
                  item.weight ? `${historyT("weight")}: ${item.weight}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <div
                    key={`${item.product_id}-${index}`}
                    className="flex justify-between gap-4 p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-gray-900">
                        {isEnglish
                          ? item.product_name
                          : item.product_name_ch || item.product_name}{" "}
                        × {item.quantity}
                      </p>
                      {options && (
                        <p className="mt-1 text-xs text-gray-500">{options}</p>
                      )}
                      <p className="mt-1 text-xs text-gray-500">
                        {t("each", {
                          price: `$${Number(item.price || 0).toFixed(2)}`,
                        })}
                      </p>
                    </div>
                    <p className="shrink-0 font-medium text-gray-900">
                      $
                      {(
                        Number(item.price || 0) * Number(item.quantity || 0)
                      ).toFixed(2)}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex justify-between text-base font-semibold text-gray-900">
              <span>{t("total")}</span>
              <span>${Number(order.total_amount || 0).toFixed(2)}</span>
            </div>
          </section>

          <section>
            <h3 className="text-sm font-semibold text-gray-900">
              {t("remarks")}
            </h3>
            <p className="mt-2 whitespace-pre-wrap rounded-lg border p-3 text-sm text-gray-700">
              {order.remarks || t("noRemarks")}
            </p>
          </section>

          <section>
            <h3 className="flex items-center text-sm font-semibold text-gray-900">
              <FileText className="mr-2 h-4 w-4 text-blue-600" />
              {t("attachments")}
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
                    <p
                      key={`${file.name}-${index}`}
                      className="break-all rounded-lg border p-3 text-sm text-gray-700"
                    >
                      {file.name}
                    </p>
                  ),
                )}
              </div>
            ) : (
              <p className="mt-2 text-sm text-gray-500">{t("noAttachments")}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
