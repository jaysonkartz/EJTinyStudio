"use client";

import OrderHistoryCharts from "@/app/components/OrderHistoryCharts";
import { useTranslations } from "next-intl";

interface Order {
  id: string;
  order_number: string;
  created_at: string;
  total_amount: number;
  status: "completed" | "pending" | "processing" | "cancelled";
  customer_email: string;
}

export default function OrderHistoryPage() {
  const t = useTranslations("Admin.orders");
  const orders: Order[] = [];

  return (
    <div className="py-4 sm:py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
          {t("title")}
        </h1>

        <div className="mt-4 sm:mt-6">
          <OrderHistoryCharts orders={orders} />
        </div>
      </div>
    </div>
  );
}
