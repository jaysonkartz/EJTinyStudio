"use client";

import { useTranslations } from "next-intl";

export default function PricingManagementPage() {
  const t = useTranslations("Admin.pricing");
  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">{t("title")}</h1>
      <p className="text-gray-600">{t("underDevelopment")}</p>
    </div>
  );
}
