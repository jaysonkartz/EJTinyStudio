"use client";

import { useCallback, useEffect, useState } from "react";

import { OrderPanel } from "@/app/components/OrderPanel";
import { useOrder } from "@/app/hooks/useOrder";
import { useSession } from "@/app/hooks/useSession";
import { useCountries } from "@/app/hooks/useCountries";
import { useWhatsApp } from "@/app/hooks/useWhatsApp";

import type { OrderReviewData } from "@/app/types/common";

const LANGUAGE_STORAGE_KEY = "sandy_pos_language";

export default function GlobalOrderPanel() {
  const {
    session,
  } = useSession();

  const {
    countryMap,
  } = useCountries();

  const {
    sendWhatsAppNotification,
  } = useWhatsApp();

  const {
    isOrderPanelOpen,
    setIsOrderPanelOpen,

    selectedProducts,

    customerName,
    customerPhone,
    customerAddress,

    isSubmitting,

    setCustomerName,
    setCustomerPhone,
    setCustomerAddress,

    updateQuantity,
    submitOrder,
  } = useOrder();

  /*
   * Start with English on both the server and browser.
   * The saved language is loaded only after mounting,
   * which avoids hydration mismatch.
   */
  const [isEnglish, setIsEnglish] =
    useState(true);

  useEffect(() => {
    try {
      const savedLanguage =
        window.localStorage.getItem(
          LANGUAGE_STORAGE_KEY
        );

      if (savedLanguage === "zh") {
        setIsEnglish(false);
      } else if (savedLanguage === "en") {
        setIsEnglish(true);
      }
    } catch (error) {
      console.error(
        "Failed to read language preference:",
        error
      );
    }
  }, []);

  /*
   * Listen for language updates from other components.
   *
   * HomePageClient can dispatch:
   *
   * window.dispatchEvent(
   *   new CustomEvent("sandy-language-change", {
   *     detail: { isEnglish: true }
   *   })
   * );
   */
  useEffect(() => {
    const handleLanguageChange = (
      event: Event
    ) => {
      const customEvent =
        event as CustomEvent<{
          isEnglish?: boolean;
        }>;

      if (
        typeof customEvent.detail
          ?.isEnglish === "boolean"
      ) {
        setIsEnglish(
          customEvent.detail.isEnglish
        );
      }
    };

    window.addEventListener(
      "sandy-language-change",
      handleLanguageChange
    );

    return () => {
      window.removeEventListener(
        "sandy-language-change",
        handleLanguageChange
      );
    };
  }, []);

  const handleClose = useCallback(() => {
    setIsOrderPanelOpen(false);
  }, [setIsOrderPanelOpen]);

  const handleSubmitOrder = useCallback(
    async (
      reviewData?: OrderReviewData
    ) => {
      const success = await submitOrder(
        session,
        isEnglish,
        sendWhatsAppNotification,
        reviewData
      );

      if (success) {
        setIsOrderPanelOpen(false);
      }
    },
    [
      session,
      isEnglish,
      sendWhatsAppNotification,
      submitOrder,
      setIsOrderPanelOpen,
    ]
  );

  return (
    <OrderPanel
      countryMap={countryMap}
      customerAddress={customerAddress}
      customerName={customerName}
      customerPhone={customerPhone}
      isEnglish={isEnglish}
      isOpen={isOrderPanelOpen}
      isSubmitting={isSubmitting}
      selectedProducts={selectedProducts}
      session={session}
      onClose={handleClose}
      onCustomerAddressChange={
        setCustomerAddress
      }
      onCustomerNameChange={
        setCustomerName
      }
      onCustomerPhoneChange={
        setCustomerPhone
      }
      onSubmitOrder={
        handleSubmitOrder
      }
      onUpdateQuantity={
        updateQuantity
      }
    />
  );
}