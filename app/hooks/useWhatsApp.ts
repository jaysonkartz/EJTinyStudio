import { useCallback } from "react";
import {
  WHATSAPP_PHONE_NUMBER,
  WHATSAPP_DEFAULT_MESSAGE,
} from "@/app/constants/app-constants";

interface OrderDetails {
  orderId: number;
  customerName: string;
  totalAmount: number;
  items: Array<{
    productName: string;
    quantity: number;
    price: number;
    variation?: string | null;
    country?: string | null;
    weight?: string | null;
  }>;
}

interface ProductInquiryDetails {
  productName: string;
  variation?: string;
  origin?: string;
  weight?: string;
}

export const useWhatsApp = () => {
  const handleCustomerService = useCallback(
    (productDetails?: ProductInquiryDetails) => {
      const inquiryLines = [WHATSAPP_DEFAULT_MESSAGE];

      if (productDetails) {
        inquiryLines.push(
          "",
          "Product details:",
          `Product: ${productDetails.productName}`
        );

        if (productDetails.variation) {
          inquiryLines.push(
            `Variation: ${productDetails.variation}`
          );
        }

        if (productDetails.origin) {
          inquiryLines.push(
            `Origin: ${productDetails.origin}`
          );
        }

        if (productDetails.weight) {
          inquiryLines.push(
            `Weight: ${productDetails.weight}`
          );
        }
      }

      const message = inquiryLines.join("\n");

      const whatsappUrl =
        `https://wa.me/${WHATSAPP_PHONE_NUMBER}` +
        `?text=${encodeURIComponent(message)}`;

      window.open(whatsappUrl, "_blank");
    },
    []
  );

  const sendWhatsAppNotification = useCallback(
    (orderDetails: OrderDetails) => {
      const itemLines = orderDetails.items.flatMap(
        (item, index) => {
          const lines = [
            `- ${item.productName} x ${item.quantity} @ $${Number(
              item.price
            ).toFixed(2)}`,
          ];

          if (item.variation) {
            lines.push(
              `  Variation: ${item.variation}`
            );
          }

          if (item.country) {
            lines.push(
              `  Country: ${item.country}`
            );
          }

          if (item.weight) {
            lines.push(
              `  Weight: ${item.weight}`
            );
          }

          if (
            index <
            orderDetails.items.length - 1
          ) {
            lines.push("");
          }

          return lines;
        }
      );

      const lines = [
        "🛍️ *New Order Notification*",
        `Order ID: ${orderDetails.orderId}`,
        `Customer: ${orderDetails.customerName}`,
        `Total Amount: $${Number(
          orderDetails.totalAmount
        ).toFixed(2)}`,
        "",
        "*Order Items:*",
        ...itemLines,
        "",
        "Please check the admin panel for more details.",
      ];

      const message = lines.join("\n");

      const whatsappUrl =
        `https://api.whatsapp.com/send` +
        `?phone=${WHATSAPP_PHONE_NUMBER}` +
        `&text=${encodeURIComponent(message)}`;

      window.open(whatsappUrl, "_blank");
    },
    []
  );

  return {
    handleCustomerService,
    sendWhatsAppNotification,
  };
};