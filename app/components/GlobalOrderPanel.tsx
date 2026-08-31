"use client";

import { useCallback } from "react";

import { OrderPanel } from "@/app/components/OrderPanel";
import { useOrder } from "@/app/hooks/useOrder";
import { useSession } from "@/app/hooks/useSession";
import { useCountries } from "@/app/hooks/useCountries";
import { useWhatsApp } from "@/app/hooks/useWhatsApp";

import type { OrderReviewData } from "@/app/types/common";
import { useLanguage } from "@/app/context/LanguageContext";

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

  const { isEnglish } = useLanguage();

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
