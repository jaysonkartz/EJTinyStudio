"use client";

import React from "react";
import { motion } from "framer-motion";
import { Bar } from "react-chartjs-2";
import { useTranslations } from "next-intl";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
);

export type OverviewTabProps = {
  dashboardStats: {
    totalProducts: number;
    totalSales: number;
    activeCustomers: number;
    pendingOrders: number;
  };
  salesChartData: { labels: string[]; sales: number[] };
  isLoadingSalesChart: boolean;
  selectedMonthQuantity: string;
  setSelectedMonthQuantity: React.Dispatch<React.SetStateAction<string>>;
  selectedMonthPrice: string;
  setSelectedMonthPrice: React.Dispatch<React.SetStateAction<string>>;
  availableMonths: string[];
  topSellingProductsByQuantity: Array<{
    category: string;
    product: string;
    variation: string;
    quantity: number;
  }>;
  topSellingProductsByPrice: Array<{
    product: string;
    variation: string;
    value: number;
  }>;
  isLoadingTopProducts: boolean;
  fetchTopSellingProducts: (month?: string, type?: string) => Promise<void>;
  recentOrders: Array<{
    id: number;
    created_at: string;
    customer_name: string;
    customer_phone: string;
    total_amount: number;
    status: string;
  }>;
  isLoadingRecentOrders: boolean;
};

export default function OverviewTab(props: OverviewTabProps) {
  const t = useTranslations("Admin.overview");
  const {
    dashboardStats,
    salesChartData,
    isLoadingSalesChart,
    selectedMonthQuantity,
    setSelectedMonthQuantity,
    selectedMonthPrice,
    setSelectedMonthPrice,
    availableMonths,
    topSellingProductsByQuantity,
    topSellingProductsByPrice,
    isLoadingTopProducts,
    fetchTopSellingProducts,
    recentOrders,
    isLoadingRecentOrders,
  } = props;

  const salesData = {
    labels:
      salesChartData.labels.length > 0 ? salesChartData.labels : [t("noSales")],
    datasets: [
      {
        label: t("totalSales"),
        data: salesChartData.sales.length > 0 ? salesChartData.sales : [0],
        backgroundColor: "rgba(54, 162, 235, 0.5)",
        borderColor: "rgba(54, 162, 235, 1)",
        borderWidth: 1,
      },
    ],
  };

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="min-w-0 space-y-4 overflow-x-hidden sm:space-y-6"
      initial={{ opacity: 0, y: 20 }}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {[
          {
            title: t("totalProducts"),
            value: dashboardStats.totalProducts.toLocaleString(),
            change: "",
          },
          {
            title: t("totalSales"),
            value: `$${dashboardStats.totalSales.toLocaleString()}`,
            change: "",
          },
          {
            title: t("activeCustomers"),
            value: dashboardStats.activeCustomers.toLocaleString(),
            change: "",
          },
          {
            title: t("pendingOrders"),
            value: dashboardStats.pendingOrders.toLocaleString(),
            change: "",
          },
        ].map((stat, index) => (
          <div
            key={index}
            className="min-w-0 rounded-xl bg-white p-3 shadow-sm sm:p-4"
          >
            <h3 className="truncate text-xs text-gray-500 sm:text-sm">
              {stat.title}
            </h3>
            <p className="mt-1 truncate text-xl font-bold sm:text-2xl">
              {stat.value}
            </p>
            {stat.change && (
              <span
                className={`text-sm ${
                  stat.change.startsWith("+")
                    ? "text-green-500"
                    : stat.change.startsWith("-")
                      ? "text-red-500"
                      : "text-gray-500"
                }`}
              >
                {t("fromLastMonth", { change: stat.change })}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="min-w-0 overflow-hidden rounded-xl bg-white p-3 shadow-sm sm:p-4">
          <h3 className="mb-4 text-base font-semibold sm:text-lg">
            {t("salesOverview")}
          </h3>
          {isLoadingSalesChart ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-gray-500">{t("loadingSales")}</div>
            </div>
          ) : salesChartData.labels.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-gray-500">{t("noSales")}</div>
            </div>
          ) : (
            <div className="relative h-64 w-full min-w-0 sm:h-80">
              <Bar
                data={salesData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      display: true,
                      position: "top" as const,
                    },
                    tooltip: {
                      callbacks: {
                        label: function (context: {
                          parsed: { y: number | null };
                        }) {
                          const value = context.parsed.y;
                          return `${t("sales")}: $${value !== null ? value.toFixed(2) : "0.00"}`;
                        },
                      },
                    },
                  },
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: {
                        callback: function (value: number | string) {
                          if (typeof value === "number") {
                            return `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                          }
                          return value;
                        },
                      },
                      title: {
                        display: true,
                        text: t("salesAxis"),
                      },
                    },
                    x: {
                      ticks: {
                        autoSkip: true,
                        maxTicksLimit: 4,
                        maxRotation: 0,
                        minRotation: 0,
                      },
                      title: {
                        display: true,
                        text: t("month"),
                      },
                    },
                  },
                }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0 rounded-xl bg-white p-3 shadow-sm sm:p-4">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-semibold sm:text-lg">
              {t("topQty")}
            </h3>
            <select
              className="w-full rounded-lg border-0 bg-blue-100 px-3 py-2 pr-8 text-sm font-medium text-blue-600 outline-none focus:ring-2 focus:ring-blue-500 sm:w-auto"
              value={selectedMonthQuantity}
              onChange={(e) => {
                setSelectedMonthQuantity(e.target.value);
                fetchTopSellingProducts(e.target.value, "quantity");
              }}
            >
              {availableMonths.map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("category")}
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("product")}
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("variation")}
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("quantity")}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoadingTopProducts ? (
                  <tr>
                    <td
                      className="px-4 py-8 text-center text-gray-500"
                      colSpan={4}
                    >
                      {t("loadingTop")}
                    </td>
                  </tr>
                ) : topSellingProductsByQuantity.length > 0 ? (
                  topSellingProductsByQuantity.map((product, index) => (
                    <tr key={index}>
                      <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                        {product.category}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                        {product.product}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                        {product.variation}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                        {product.quantity.toLocaleString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      className="px-4 py-8 text-center text-gray-500"
                      colSpan={4}
                    >
                      {t("noSalesMonth", { month: selectedMonthQuantity })}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="min-w-0 rounded-xl bg-white p-3 shadow-sm sm:p-4">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-semibold sm:text-lg">
              {t("topPrice")}
            </h3>
            <select
              className="w-full rounded-lg border-0 bg-blue-100 px-3 py-2 pr-8 text-sm font-medium text-blue-600 outline-none focus:ring-2 focus:ring-blue-500 sm:w-auto"
              value={selectedMonthPrice}
              onChange={(e) => {
                setSelectedMonthPrice(e.target.value);
                fetchTopSellingProducts(e.target.value, "price");
              }}
            >
              {availableMonths.map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("product")}
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("variation")}
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    {t("value")}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoadingTopProducts ? (
                  <tr>
                    <td
                      className="px-4 py-8 text-center text-gray-500"
                      colSpan={3}
                    >
                      {t("loadingTop")}
                    </td>
                  </tr>
                ) : topSellingProductsByPrice.length > 0 ? (
                  topSellingProductsByPrice.map((product, index) => (
                    <tr key={index}>
                      <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                        {product.product}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                        {product.variation}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">
                        ${product.value.toLocaleString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      className="px-4 py-8 text-center text-gray-500"
                      colSpan={3}
                    >
                      {t("noSalesMonth", { month: selectedMonthPrice })}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="min-w-0 rounded-xl bg-white p-3 shadow-sm sm:p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">{t("recent")}</h3>
        </div>
        <div className="space-y-3 sm:hidden">
          {isLoadingRecentOrders ? (
            <div className="py-8 text-center text-sm text-gray-500">
              {t("loadingRecent")}
            </div>
          ) : recentOrders.length > 0 ? (
            recentOrders.map((order) => (
              <article
                key={order.id}
                className="min-w-0 rounded-lg border border-gray-200 p-3"
              >
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                      {t("orderId")}
                    </p>
                    <p className="font-semibold text-blue-600">#{order.id}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${
                      order.status === "completed"
                        ? "bg-green-100 text-green-800"
                        : order.status === "pending"
                          ? "bg-yellow-100 text-yellow-800"
                          : order.status === "cancelled"
                            ? "bg-red-100 text-red-800"
                            : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {order.status.charAt(0).toUpperCase() +
                      order.status.slice(1)}
                  </span>
                </div>
                <div className="mt-3 grid min-w-0 grid-cols-2 gap-3 border-t border-gray-100 pt-3 text-sm">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">{t("date")}</p>
                    <p className="truncate">
                      {new Date(order.created_at).toLocaleDateString("en-GB")}
                    </p>
                  </div>
                  <div className="min-w-0 text-right">
                    <p className="text-xs text-gray-500">{t("description")}</p>
                    <p className="truncate font-medium">
                      {order.customer_name} · $
                      {order.total_amount
                        ? order.total_amount.toFixed(2)
                        : "0.00"}
                    </p>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="py-8 text-center text-sm text-gray-500">
              {t("noRecent")}
            </div>
          )}
        </div>

        <div className="hidden overflow-hidden sm:block">
          <table className="w-full table-fixed divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="w-[14%] px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  {t("orderId")}
                </th>
                <th className="w-[22%] px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  {t("date")}
                </th>
                <th className="w-[44%] px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  {t("description")}
                </th>
                <th className="w-[20%] px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  {t("status")}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoadingRecentOrders ? (
                <tr>
                  <td
                    className="px-6 py-8 text-center text-gray-500"
                    colSpan={4}
                  >
                    {t("loadingRecent")}
                  </td>
                </tr>
              ) : recentOrders.length > 0 ? (
                recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-4 py-4 font-medium text-blue-600">
                      {order.id}
                    </td>
                    <td className="px-4 py-4">
                      {new Date(order.created_at).toLocaleDateString("en-GB")}
                    </td>
                    <td className="truncate px-4 py-4">
                      {order.customer_name} - $
                      {order.total_amount
                        ? order.total_amount.toFixed(2)
                        : "0.00"}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          order.status === "completed"
                            ? "bg-green-100 text-green-800"
                            : order.status === "pending"
                              ? "bg-yellow-100 text-yellow-800"
                              : order.status === "cancelled"
                                ? "bg-red-100 text-red-800"
                                : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {order.status.charAt(0).toUpperCase() +
                          order.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    className="px-6 py-8 text-center text-gray-500"
                    colSpan={4}
                  >
                    {t("noRecent")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
