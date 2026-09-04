"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { Eye, ShoppingBag } from "lucide-react";
import { supabase } from "@/app/lib/supabaseClient";
import OrderDetailsModal from "@/app/components/OrderDetailsModal";
import { useTranslations } from "next-intl";
import { useLanguage } from "@/app/context/LanguageContext";

const OrderHistoryAnalytics = dynamic(
  () =>
    import(
      "@/app/components/OrderHistoryAnalytics"
    ),
  {
    ssr: false,
    loading: () => (
      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="h-[280px] animate-pulse rounded-lg bg-white p-6 shadow-xl" />
        <div className="h-[280px] animate-pulse rounded-lg bg-white p-6 shadow-xl" />
      </div>
    ),
  }
);

const REORDER_PAYLOAD_KEY =
  "reorder_payload_v2";

export type OrderRecord = {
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

export type OrderItemRecord = {
  order_id: string | number;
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

export default function OrderHistory() {
  const t = useTranslations("OrderHistory");
  const { isEnglish } = useLanguage();
  const [orders, setOrders] =
    useState<OrderRecord[]>([]);

  const [itemsData, setItemsData] =
    useState<OrderItemRecord[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [
    reorderingId,
    setReorderingId,
  ] = useState<string | null>(null);

  const [
    currentPage,
    setCurrentPage,
  ] = useState(1);

  const [hasMore, setHasMore] =
    useState(true);

  const [
    loadingMore,
    setLoadingMore,
  ] = useState(false);

  const [selectedOrder, setSelectedOrder] =
    useState<OrderRecord | null>(null);

  const userIdRef =
    useRef<string | null>(null);

  const ordersPerPage = 5;
  const router = useRouter();

  const handleReorder = async (
    orderId: string | number
  ) => {
    try {
      const orderIdStr =
        String(orderId);

      setReorderingId(
        orderIdStr
      );

      const selectedOrder =
        orders.find(
          (order) =>
            String(order.id) ===
            orderIdStr
        );

      const {
        data: items,
        error: itemsError,
      } = await (
        supabase.from(
          "order_items"
        ) as any
      )
        .select(`
          product_id,
          quantity,
          price,
          product_name,
          variation,
          variation_ch,
          country,
          country_ch,
          weight
        `)
        .eq(
          "order_id",
          orderId
        );

      if (itemsError) {
        console.error(
          "Error fetching reorder items:",
          {
            message:
              itemsError.message,
            details:
              itemsError.details,
            hint:
              itemsError.hint,
            code:
              itemsError.code,
          }
        );

        alert(
          `Failed to load order items: ${itemsError.message}`
        );

        return;
      }

      if (
        !items ||
        items.length === 0
      ) {
        alert(
          "No items found for this order."
        );

        return;
      }

      const productIds =
        Array.from(
          new Set(
            items
              .map(
                (
                  item: OrderItemRecord
                ) =>
                  item.product_id
              )
              .filter(
                (
                  id: unknown
                ): id is
                  | string
                  | number =>
                  id !== null &&
                  id !== undefined
              )
          )
        );

      if (
        productIds.length === 0
      ) {
        alert(
          "No valid products were found in this order."
        );

        return;
      }

      const {
        data: products,
        error: productsError,
      } = await supabase
        .from("products")
        .select("*")
        .in(
          "id",
          productIds
        );

      if (productsError) {
        console.error(
          "Error fetching product details for reorder:",
          {
            message:
              productsError.message,
            details:
              productsError.details,
            hint:
              productsError.hint,
            code:
              productsError.code,
            productIds,
          }
        );

        alert(
          `Unable to reorder: ${productsError.message}`
        );

        return;
      }

      const productMap =
        new Map(
          (
            products ?? []
          ).map(
            (product: any) => [
              String(
                product.id
              ),
              product,
            ]
          )
        );

      const reorderItems =
        items.map(
          (
            item: OrderItemRecord
          ) => {
            const currentProduct =
              productMap.get(
                String(
                  item.product_id
                )
              );

            const product =
              currentProduct
                ? {
                    ...currentProduct,

                    Variation:
                      item.variation ??
                      currentProduct
                        .Variation ??
                      null,

                    Variation_CH:
                      item.variation_ch ??
                      currentProduct
                        .Variation_CH ??
                      null,

                    /*
                     * Restore the exact product country
                     * identity from the current product.
                     * Keep readable names separately.
                     */
                    Country:
                      currentProduct
                        .Country ??
                      item.country ??
                      null,

                    Country_of_origin:
                      item.country ??
                      currentProduct
                        .Country_of_origin ??
                      null,

                    Country_CH:
                      item.country_ch ??
                      currentProduct
                        .Country_CH ??
                      null,

                    weight:
                      item.weight ??
                      currentProduct
                        .weight ??
                      null,

                    price:
                      Number(
                        item.price ??
                          currentProduct
                            .price ??
                          0
                      ),
                  }
                : {
                    id:
                      item.product_id,

                    "Item Code":
                      "",

                    Product:
                      item.product_name,

                    Product_CH:
                      item.product_name,

                    Category:
                      "",

                    Variation:
                      item.variation ??
                      null,

                    Variation_CH:
                      item.variation_ch ??
                      null,

                    Country:
                      item.country ??
                      null,

                    Country_of_origin:
                      item.country ??
                      null,

                    Country_CH:
                      item.country_ch ??
                      null,

                    weight:
                      item.weight ??
                      "",

                    UOM: "",
                    uom: "",

                    price:
                      Number(
                        item.price ||
                          0
                      ),

                    stock_quantity:
                      0,

                    image_url:
                      "/product-placeholder.svg",
                  };

            return {
              product,

              quantity:
                Math.max(
                  1,
                  Number(
                    item.quantity
                  ) || 1
                ),
            };
          }
        );

      const reorderPayload = {
        sourceOrderId:
          orderIdStr,

        createdAt:
          new Date().toISOString(),

        customerName:
          selectedOrder
            ?.customer_name ||
          "",

        customerPhone:
          selectedOrder
            ?.customer_phone ||
          "",

        customerAddress:
          selectedOrder
            ?.customer_address ||
          "",

        items:
          reorderItems,
      };

      localStorage.setItem(
        REORDER_PAYLOAD_KEY,
        JSON.stringify(
          reorderPayload
        )
      );

      router.push(
        "/?order=true&reorder=true"
      );
    } catch (error: any) {
      console.error(
        "Reorder failed:",
        {
          message:
            error?.message,
          details:
            error?.details,
          hint:
            error?.hint,
          code:
            error?.code,
          fullError:
            error,
        }
      );

      alert(
        `Reorder failed: ${
          error?.message ||
          "Unknown error"
        }`
      );
    } finally {
      setReorderingId(
        null
      );
    }
  };

  const fetchOrders =
    useCallback(
      async (
        page: number,
        isLoadMore = false
      ) => {
        const setLoadingState =
          isLoadMore
            ? setLoadingMore
            : setLoading;

        try {
          setLoadingState(
            true
          );

          if (
            !userIdRef.current
          ) {
            const {
              data: {
                user,
              },
            } =
              await supabase.auth.getUser();

            if (!user) {
              router.push(
                "/"
              );

              return;
            }

            userIdRef.current =
              user.id;
          }

          const from =
            (page - 1) *
            ordersPerPage;

          const to =
            from +
            ordersPerPage -
            1;

          const {
            data:
              ordersData = [],
            count,
            error:
              ordersError,
          } = await (
            supabase.from(
              "orders"
            ) as any
          )
            .select(
              `
                id,
                created_at,
                total_amount,
                status,
                customer_name,
                customer_phone,
                customer_address,
                remarks,
                purchase_order,
                uploaded_files
              `,
              {
                count:
                  "planned",
              }
            )
            .eq(
              "user_id",
              userIdRef.current
            )
            .order(
              "created_at",
              {
                ascending:
                  false,
              }
            )
            .range(
              from,
              to
            );

          if (ordersError) {
            throw ordersError;
          }

          const nextOrders =
            (ordersData ??
              []) as OrderRecord[];

          const orderIds =
            nextOrders.map(
              (order) =>
                order.id
            );

          let nextItems: OrderItemRecord[] =
            [];

          if (
            orderIds.length >
            0
          ) {
            const {
              data:
                orderItemData = [],
              error:
                orderItemsError,
            } = await (
              supabase.from(
                "order_items"
              ) as any
            )
              .select(`
                order_id,
                product_id,
                quantity,
                price,
                product_name,
                variation,
                variation_ch,
                country,
                country_ch,
                weight
              `)
              .in(
                "order_id",
                orderIds
              );

            if (
              orderItemsError
            ) {
              throw orderItemsError;
            }

            const rawItems = (orderItemData ?? []) as OrderItemRecord[];
            const productIds = Array.from(
              new Set(rawItems.map((item) => item.product_id).filter(Boolean))
            );

            if (productIds.length > 0) {
              const { data: localizedProducts } = await supabase
                .from("products")
                .select("id, Product_CH, Variation_CH, Country")
                .in("id", productIds);

              const countryIds = Array.from(
                new Set(
                  (localizedProducts ?? [])
                    .map((product: any) => product.Country)
                    .filter((id: unknown) => id !== null && id !== undefined && id !== "")
                )
              );

              const { data: localizedCountries } = countryIds.length
                ? await supabase
                    .from("countries")
                    .select("id, chineseName")
                    .in("id", countryIds)
                : { data: [] };

              const countryChineseMap = new Map(
                (localizedCountries ?? []).map((country: any) => [
                  String(country.id),
                  country.chineseName,
                ])
              );
              const localizedProductMap = new Map(
                (localizedProducts ?? []).map((product: any) => [String(product.id), product])
              );

              nextItems = rawItems.map((item) => {
                const product = localizedProductMap.get(String(item.product_id)) as any;

                return {
                  ...item,
                  product_name_ch: product?.Product_CH || null,
                  variation_ch: item.variation_ch || product?.Variation_CH || null,
                  country_ch:
                    item.country_ch ||
                    (product?.Country != null
                      ? countryChineseMap.get(String(product.Country)) || null
                      : null),
                };
              });
            } else {
              nextItems = rawItems;
            }
          }

          if (isLoadMore) {
            setOrders(
              (previous) => [
                ...previous,
                ...nextOrders,
              ]
            );

            setItemsData(
              (previous) => [
                ...previous,
                ...nextItems,
              ]
            );
          } else {
            setOrders(
              nextOrders
            );

            setItemsData(
              nextItems
            );
          }

          setHasMore(
            count
              ? from +
                  ordersPerPage <
                count
              : false
          );
        } catch (
          error: any
        ) {
          console.error(
            "Error fetching order history:",
            {
              message:
                error?.message,
              details:
                error?.details,
              hint:
                error?.hint,
              code:
                error?.code,
              fullError:
                error,
            }
          );
        } finally {
          setLoadingState(
            false
          );
        }
      },
      [
        ordersPerPage,
        router,
      ]
    );

  const loadMore = () => {
    if (
      loadingMore ||
      !hasMore
    ) {
      return;
    }

    const nextPage =
      currentPage + 1;

    setCurrentPage(
      nextPage
    );

    fetchOrders(
      nextPage,
      true
    );
  };

  useEffect(() => {
    fetchOrders(1);
  }, [fetchOrders]);

  const orderItems =
    useMemo(() => {
      return itemsData.reduce<
        Record<
          string,
          OrderItemRecord[]
        >
      >(
        (
          result,
          item
        ) => {
          const orderId =
            String(
              item.order_id
            );

          if (
            !result[
              orderId
            ]
          ) {
            result[
              orderId
            ] = [];
          }

          result[
            orderId
          ].push(
            item
          );

          return result;
        },
        {}
      );
    }, [itemsData]);

  const chartOrders =
    useMemo(
      () =>
        orders.map(
          (order) => ({
            created_at:
              order.created_at,

            total_amount:
              Number(
                order.total_amount ||
                  0
              ),

            status:
              order.status ||
              "",
          })
        ),
      [orders]
    );

  const hasChartsData =
    chartOrders.length > 0;

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "pending": return t("status.pending");
      case "completed": return t("status.completed");
      case "cancelled": return t("status.cancelled");
      case "processing": return t("status.processing");
      case "shipped": return t("status.shipped");
      case "paid": return t("status.paid");
      default: return t("status.unknown");
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <a
          className="inline-flex w-fit items-center rounded-md bg-blue-500 px-4 py-2 text-white transition-colors hover:bg-blue-600"
          href="/"
        >
          <svg
            className="mr-2 h-5 w-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
            />
          </svg>

          {t("back")}
        </a>
      </div>

      {hasChartsData && (
        <div className="hidden md:block">
          <OrderHistoryAnalytics
            orders={
              chartOrders
            }
          />
        </div>
      )}

      <div className="space-y-6">
        {orders.length ===
          0 && !loading ? (
          <div className="py-8 text-center">
            <p className="text-gray-500">
              {t("noOrders")}
            </p>
          </div>
        ) : (
          orders.map(
            (order) => {
              const status =
                (
                  order.status ??
                  ""
                ).toLowerCase();

              const items =
                orderItems[
                  String(
                    order.id
                  )
                ] ?? [];

              return (
                <div
                  key={
                    order.id
                  }
                  className="overflow-visible rounded-lg bg-white shadow-xl"
                >
                  <div className="p-5 sm:p-6">
                    <div className="mb-4 flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-lg font-medium text-gray-900">
                            {t("order", { id: order.id })}
                          </h3>

                          <p className="text-sm text-gray-500">
                            {new Date(
                              order.created_at
                            ).toLocaleDateString(
                              isEnglish ? "en-SG" : "zh-SG",
                              {
                                day: "2-digit",
                                month:
                                  "2-digit",
                                year: "numeric",
                              }
                            )}
                          </p>
                        </div>

                        <span className="shrink-0 text-lg font-medium text-gray-900">
                          $
                          {Number(
                            order.total_amount ||
                              0
                          ).toFixed(
                            2
                          )}
                        </span>
                      </div>

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <span
                          className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-sm font-medium ${
                            status ===
                            "completed"
                              ? "bg-green-100 text-green-800"
                              : status ===
                                  "pending"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-red-100 text-red-800"
                          }`}
                        >
                          {getStatusLabel(status)}
                        </span>

                        <div className="flex w-full gap-2 sm:w-auto">
                          <button
                            type="button"
                            className="inline-flex flex-1 items-center justify-center rounded-md border border-blue-500 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 sm:flex-none"
                            onClick={() => setSelectedOrder(order)}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            {t("viewDetails")}
                          </button>

                          <button
                            type="button"
                            className={`inline-flex flex-1 items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-all duration-200 sm:flex-none ${
                              reorderingId === String(order.id)
                                ? "cursor-not-allowed bg-gray-200 text-gray-500"
                                : "bg-green-500 text-white shadow hover:-translate-y-0.5 hover:bg-green-600 hover:shadow-md"
                            }`}
                            disabled={reorderingId === String(order.id)}
                            onClick={() => handleReorder(order.id)}
                          >
                            <ShoppingBag className="mr-2 h-4 w-4" />
                            {reorderingId === String(order.id) ? t("preparing") : t("reorder")}
                          </button>
                        </div>
                      </div>
                    </div>

                    {items.length >
                      0 && (
                      <div className="mt-4">
                        <h4 className="mb-2 text-sm font-medium text-gray-500">
                          {t("items")}
                        </h4>

                        <div className="space-y-3">
                          {items.map(
                            (
                              item,
                              index
                            ) => {
                              /*
                               * English Order History:
                               * Always prefer country.
                               * Only use country_ch as fallback
                               * when English country is missing.
                               */
                              const countryName =
                                (isEnglish ? item.country : item.country_ch) ||
                                item.country ||
                                null;

                              const variationName =
                                (isEnglish ? item.variation : item.variation_ch) ||
                                item.variation ||
                                null;

                              const optionText =
                                [
                                  variationName
                                    ? `${t("variation")}: ${variationName}`
                                    : null,

                                  countryName
                                    ? `${t("country")}: ${countryName}`
                                    : null,

                                  item.weight
                                    ? `${t("weight")}: ${item.weight}`
                                    : null,
                                ]
                                  .filter(
                                    Boolean
                                  )
                                  .join(
                                    " · "
                                  );

                              return (
                                <div
                                  key={`${item.product_id}-${index}`}
                                  className="flex items-start justify-between gap-3 text-sm"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="break-words text-gray-900">
                                      {
                                        isEnglish
                                          ? item.product_name
                                          : item.product_name_ch || item.product_name
                                      }{" "}
                                      x{" "}
                                      {
                                        item.quantity
                                      }
                                    </div>

                                    {optionText && (
                                      <div className="mt-1 block break-words text-xs leading-5 text-gray-500">
                                        {
                                          optionText
                                        }
                                      </div>
                                    )}
                                  </div>

                                  <span className="shrink-0 text-gray-500">
                                    $
                                    {(
                                      Number(
                                        item.price ||
                                          0
                                      ) *
                                      Number(
                                        item.quantity ||
                                          0
                                      )
                                    ).toFixed(
                                      2
                                    )}
                                  </span>
                                </div>
                              );
                            }
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            }
          )
        )}

        {hasMore && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              className={`rounded-md px-6 py-3 text-sm font-medium transition-colors ${
                loadingMore
                  ? "cursor-not-allowed bg-gray-200 text-gray-500"
                  : "bg-blue-500 text-white hover:bg-blue-600"
              }`}
              disabled={
                loadingMore
              }
              onClick={
                loadMore
              }
            >
              {loadingMore ? (
                <div className="flex items-center">
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white" />

                  {t("loading")}
                </div>
              ) : (
                t("loadMore")
              )}
            </button>
          </div>
        )}
      </div>

      {hasChartsData && (
        <div className="mt-8 block md:hidden">
          <OrderHistoryAnalytics
            orders={
              chartOrders
            }
          />
        </div>
      )}

      {selectedOrder && (
        <OrderDetailsModal
          items={orderItems[String(selectedOrder.id)] ?? []}
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
}
