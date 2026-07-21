"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/app/lib/supabaseClient";
import {
  OrderDetails,
  OrderReviewData,
  isAuthenticatedSession,
} from "@/app/types/common";
import { STORAGE_KEYS } from "@/app/constants/app-constants";
import type { Product } from "@/app/types/product";

export type OrderCartItem = {
  product: Product;
  quantity: number;
};

export type UseOrderReturn = {
  selectedProducts: OrderCartItem[];

  customerName: string;
  customerPhone: string;
  customerAddress: string;

  isSubmitting: boolean;
  isOrderPanelOpen: boolean;

  setIsOrderPanelOpen: React.Dispatch<
    React.SetStateAction<boolean>
  >;

  setCustomerName: (name: string) => void;
  setCustomerPhone: (phone: string) => void;
  setCustomerAddress: (address: string) => void;

  addToOrder: (product: Product) => void;

  updateQuantity: (
    cartKey: string,
    newQuantity: number
  ) => void;

  replaceCartItem: (
    oldCartKey: string,
    newProduct: Product,
    quantity: number
  ) => void;

  clearOrder: () => void;

  replaceOrder: (payload: {
    selectedProducts: OrderCartItem[];
    customerName?: string;
    customerPhone?: string;
    customerAddress?: string;
  }) => void;

  submitOrder: (
    session: Session | null,
    isEnglish: boolean,
    sendWhatsAppNotification: (
      orderDetails: OrderDetails
    ) => void,
    reviewData?: OrderReviewData
  ) => Promise<boolean>;
};

type CartContextType = UseOrderReturn;

type StoredOrder = {
  selectedProducts: OrderCartItem[];
  customerName: string;
  customerPhone: string;
  customerAddress: string;
};

type CountryRecord = {
  id: string | number;
  country: string | null;
  chineseName: string | null;
};

type CountryDetails = {
  english: string | null;
  chinese: string | null;
};

type ExtendedProduct = Product & {
  Variation?: string | null;
  Variation_CH?: string | null;
  Country?: string | number | null;
  Country_CH?: string | null;
  weight?: string | number | null;
};

const OrderContext =
  createContext<CartContextType | undefined>(
    undefined
  );

const STORAGE_KEY =
  STORAGE_KEYS.PENDING_ORDER;

const readStored = (): StoredOrder | null => {
  if (
    typeof window ===
    "undefined"
  ) {
    return null;
  }

  try {
    const raw =
      localStorage.getItem(
        STORAGE_KEY
      );

    return raw
      ? (JSON.parse(
          raw
        ) as StoredOrder)
      : null;
  } catch (error) {
    console.error(
      "Failed to read stored order:",
      error
    );

    return null;
  }
};

const writeStored = (
  data: StoredOrder
) => {
  if (
    typeof window ===
    "undefined"
  ) {
    return;
  }

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(data)
    );
  } catch (error) {
    console.error(
      "Failed to save order:",
      error
    );
  }
};

const clearStored = () => {
  if (
    typeof window ===
    "undefined"
  ) {
    return;
  }

  localStorage.removeItem(
    STORAGE_KEY
  );
};

/*
 * Each combination must have its own cart key.
 *
 * Examples:
 * Red Bean + 4.50mm + China + 25kg
 * Red Bean + 6.00mm + China + 25kg
 *
 * These must remain as different cart items.
 */
export const getCartKey = (
  product: Product
) => {
  const typedProduct =
    product as ExtendedProduct;

  return JSON.stringify({
    id: String(
      typedProduct.id
    ),

    variation: String(
      typedProduct.Variation ??
        ""
    ),

    country: String(
      typedProduct.Country ??
        ""
    ),

    weight: String(
      typedProduct.weight ??
        ""
    ),
  });
};

export default function CartProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [
    selectedProducts,
    setSelectedProducts,
  ] = useState<
    OrderCartItem[]
  >([]);

  const [
    customerName,
    setCustomerName,
  ] = useState("");

  const [
    customerPhone,
    setCustomerPhone,
  ] = useState("");

  const [
    customerAddress,
    setCustomerAddress,
  ] = useState("");

  const [
    hasHydrated,
    setHasHydrated,
  ] = useState(false);

  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

  const [
    isOrderPanelOpen,
    setIsOrderPanelOpen,
  ] = useState(false);

  useEffect(() => {
    const stored =
      readStored();

    if (stored) {
      setSelectedProducts(
        stored.selectedProducts ??
          []
      );

      setCustomerName(
        stored.customerName ??
          ""
      );

      setCustomerPhone(
        stored.customerPhone ??
          ""
      );

      setCustomerAddress(
        stored.customerAddress ??
          ""
      );
    }

    setHasHydrated(true);
  }, []);

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    const timeout =
      window.setTimeout(
        () => {
          writeStored({
            selectedProducts,
            customerName,
            customerPhone,
            customerAddress,
          });
        },
        120
      );

    return () =>
      window.clearTimeout(
        timeout
      );
  }, [
    hasHydrated,
    selectedProducts,
    customerName,
    customerPhone,
    customerAddress,
  ]);

  const addToOrder =
    useCallback(
      (product: Product) => {
        const cartKey =
          getCartKey(product);

        setSelectedProducts(
          (previous) => {
            const existingItem =
              previous.find(
                (item) =>
                  getCartKey(
                    item.product
                  ) === cartKey
              );

            if (
              existingItem
            ) {
              return previous.map(
                (item) =>
                  getCartKey(
                    item.product
                  ) === cartKey
                    ? {
                        ...item,
                        quantity:
                          item.quantity +
                          1,
                      }
                    : item
              );
            }

            return [
              ...previous,
              {
                product,
                quantity: 1,
              },
            ];
          }
        );
      },
      []
    );

  const updateQuantity =
    useCallback(
      (
        cartKey: string,
        newQuantity: number
      ) => {
        if (
          newQuantity < 1
        ) {
          setSelectedProducts(
            (previous) =>
              previous.filter(
                (item) =>
                  getCartKey(
                    item.product
                  ) !== cartKey
              )
          );

          return;
        }

        setSelectedProducts(
          (previous) =>
            previous.map(
              (item) =>
                getCartKey(
                  item.product
                ) === cartKey
                  ? {
                      ...item,
                      quantity:
                        newQuantity,
                    }
                  : item
            )
        );
      },
      []
    );

  const replaceCartItem =
    useCallback(
      (
        oldCartKey: string,
        newProduct: Product,
        quantity: number
      ) => {
        setSelectedProducts(
          (previous) => {
            const newCartKey =
              getCartKey(
                newProduct
              );

            const safeQuantity =
              Math.max(
                1,
                Number(
                  quantity
                ) || 1
              );

            if (
              oldCartKey ===
              newCartKey
            ) {
              return previous;
            }

            const targetExists =
              previous.some(
                (item) =>
                  getCartKey(
                    item.product
                  ) ===
                  newCartKey
              );

            if (
              targetExists
            ) {
              return previous
                .filter(
                  (item) =>
                    getCartKey(
                      item.product
                    ) !==
                    oldCartKey
                )
                .map(
                  (item) =>
                    getCartKey(
                      item.product
                    ) ===
                    newCartKey
                      ? {
                          ...item,
                          quantity:
                            item.quantity +
                            safeQuantity,
                        }
                      : item
                );
            }

            return previous.map(
              (item) =>
                getCartKey(
                  item.product
                ) === oldCartKey
                  ? {
                      product:
                        newProduct,

                      quantity:
                        safeQuantity,
                    }
                  : item
            );
          }
        );
      },
      []
    );

  const clearOrder =
    useCallback(() => {
      setSelectedProducts(
        []
      );

      setCustomerName("");
      setCustomerPhone("");
      setCustomerAddress("");

      clearStored();
    }, []);

  const replaceOrder =
    useCallback(
      (payload: {
        selectedProducts: OrderCartItem[];
        customerName?: string;
        customerPhone?: string;
        customerAddress?: string;
      }) => {
        const nextProducts =
          payload.selectedProducts ??
          [];

        const nextCustomerName =
          payload.customerName ??
          "";

        const nextCustomerPhone =
          payload.customerPhone ??
          "";

        const nextCustomerAddress =
          payload.customerAddress ??
          "";

        setSelectedProducts(
          nextProducts
        );

        setCustomerName(
          nextCustomerName
        );

        setCustomerPhone(
          nextCustomerPhone
        );

        setCustomerAddress(
          nextCustomerAddress
        );

        writeStored({
          selectedProducts:
            nextProducts,

          customerName:
            nextCustomerName,

          customerPhone:
            nextCustomerPhone,

          customerAddress:
            nextCustomerAddress,
        });
      },
      []
    );

  const submitOrder =
    useCallback(
      async (
        session: Session | null,
        isEnglish: boolean,
        sendWhatsAppNotification: (
          orderDetails: OrderDetails
        ) => void,
        reviewData?: OrderReviewData
      ): Promise<boolean> => {
        if (
          !isAuthenticatedSession(
            session
          )
        ) {
          alert(
            isEnglish
              ? "Please log in to submit an order"
              : "请登录以提交订单"
          );

          return false;
        }

        if (
          selectedProducts.length ===
          0
        ) {
          alert(
            isEnglish
              ? "Please add at least one product to the order"
              : "请至少添加一个产品到订单"
          );

          return false;
        }

        if (
          !customerName ||
          !customerPhone ||
          !customerAddress
        ) {
          alert(
            isEnglish
              ? "Please provide customer name, mobile number, and address"
              : "请提供客户姓名、电话号码和地址"
          );

          return false;
        }

        setIsSubmitting(
          true
        );

        try {
          const totalAmount =
            selectedProducts.reduce(
              (
                total,
                item
              ) =>
                total +
                Number(
                  item.product
                    .price || 0
                ) *
                  item.quantity,
              0
            );

          let uploadedFileUrls: string[] =
            [];

          if (
            reviewData
              ?.uploadedFiles
              ?.length
          ) {
            const uploadPromises =
              reviewData.uploadedFiles.map(
                async (
                  file
                ) => {
                  const fileExtension =
                    file.name
                      .split(".")
                      .pop();

                  const fileName =
                    `${Date.now()}-${Math.random()
                      .toString(
                        36
                      )
                      .substring(
                        2
                      )}.${fileExtension}`;

                  const filePath =
                    `orders/${session.user.id}/${fileName}`;

                  const {
                    error:
                      uploadError,
                  } =
                    await supabase.storage
                      .from(
                        "order-files"
                      )
                      .upload(
                        filePath,
                        file
                      );

                  if (
                    uploadError
                  ) {
                    console.error(
                      "Order file upload failed:",
                      {
                        message:
                          uploadError.message,
                        fullError:
                          uploadError,
                      }
                    );

                    return null;
                  }

                  const {
                    data: {
                      publicUrl,
                    },
                  } =
                    supabase.storage
                      .from(
                        "order-files"
                      )
                      .getPublicUrl(
                        filePath
                      );

                  return publicUrl;
                }
              );

            const uploadResults =
              await Promise.all(
                uploadPromises
              );

            uploadedFileUrls =
              uploadResults.filter(
                (
                  url
                ): url is string =>
                  Boolean(url)
              );
          }

          /*
           * Create the main order first.
           */
          const {
            data: order,
            error:
              orderError,
          } = await supabase
            .from("orders")
            .insert([
              {
                status:
                  "pending",

                total_amount:
                  totalAmount,

                user_id:
                  session.user.id,

                customer_name:
                  customerName,

                customer_phone:
                  customerPhone,

                customer_address:
                  customerAddress,

                remarks:
                  reviewData
                    ?.remarks ||
                  null,

                purchase_order:
                  reviewData
                    ?.purchaseOrder ||
                  null,

                uploaded_files:
                  uploadedFileUrls.length >
                  0
                    ? uploadedFileUrls
                    : null,
              },
            ])
            .select()
            .single();

          if (orderError) {
            console.error(
              "Order insert failed:",
              {
                message:
                  orderError.message,
                details:
                  orderError.details,
                hint:
                  orderError.hint,
                code:
                  orderError.code,
              }
            );

            throw orderError;
          }

          /*
           * products.Country contains countries.id.
           *
           * Collect all country IDs from the selected
           * products and fetch readable names from
           * the countries table.
           */
          const countryIds = Array.from(
            new Set(
              selectedProducts
                .map((item) => String(item.product.Country ?? "").trim())
                .filter((countryId) => countryId.length > 0)
            )
          );
          
          const countryMap = new Map<
            string,
            {
              english: string | null;
              chinese: string | null;
            }
          >();
          
          if (countryIds.length > 0) {
            const {
              data: countriesData,
              error: countriesError,
            } = await supabase
              .from("countries")
              .select('id, country, "chineseName"')
              .in("id", countryIds.map(Number));
          
            if (countriesError) {
              console.error("Countries query failed:", {
                message: countriesError.message,
                details: countriesError.details,
                hint: countriesError.hint,
                code: countriesError.code,
                countryIds,
              });
          
              throw countriesError;
            }
          
            (countriesData ?? []).forEach((country: any) => {
              countryMap.set(String(country.id), {
                english: country.country ?? null,
                chinese: country.chineseName ?? null,
              });
            });
          }

          /*
           * Save a snapshot of each selected variant.
           *
           * country stores English name.
           * country_ch stores Chinese name.
           */
          const orderItems = selectedProducts.map((item) => {
            const product = item.product;
          
            const countryId = String(
              product.Country ?? ""
            ).trim();
          
            const countryDetails =
              countryMap.get(countryId);
          
            return {
              order_id: order.id,
              product_id: product.id,
              quantity: item.quantity,
          
              price: Number(product.price || 0),
          
              total_price:
                Number(product.price || 0) *
                item.quantity,
          
              product_name: isEnglish
                ? product.Product
                : product.Product_CH ||
                  product.Product,
          
              product_code:
                product["Item Code"] || "N/A",
          
              variation:
                product.Variation
                  ? String(product.Variation)
                  : null,
          
              variation_ch:
                product.Variation_CH
                  ? String(product.Variation_CH)
                  : null,
          
              country:
                countryDetails?.english ??
                null,
          
              country_ch:
                countryDetails?.chinese ??
                null,
          
              weight:
                product.weight
                  ? String(product.weight)
                  : null,
          
              created_at:
                new Date().toISOString(),
            };
          });

          const {
            error:
              itemsError,
          } = await supabase
            .from(
              "order_items"
            )
            .insert(
              orderItems
            );

          if (itemsError) {
            console.error(
              "Order items insert failed:",
              {
                message:
                  itemsError.message,
                details:
                  itemsError.details,
                hint:
                  itemsError.hint,
                code:
                  itemsError.code,
                orderItems,
              }
            );

            throw itemsError;
          }

          /*
           * Build WhatsApp items using readable
           * country names from countries table.
           */
          const whatsappItems =
            selectedProducts.map(
              (item) => {
                const product =
                  item.product as ExtendedProduct;

                const countryDetails =
                  countryMap.get(
                    String(
                      product.Country ??
                        ""
                    )
                  );

                return {
                  productName:
                    isEnglish
                      ? product.Product
                      : product.Product_CH ||
                        product.Product,

                  variation:
                    isEnglish
                      ? product.Variation ??
                        null
                      : product.Variation_CH ||
                        product.Variation ||
                        null,

                  country:
                    isEnglish
                      ? countryDetails
                          ?.english ??
                        null
                      : countryDetails
                          ?.chinese ||
                        countryDetails
                          ?.english ||
                        null,

                  weight:
                    product.weight !==
                      null &&
                    product.weight !==
                      undefined
                      ? String(
                          product.weight
                        )
                      : null,

                  quantity:
                    item.quantity,

                  price:
                    Number(
                      product.price ||
                        0
                    ),
                };
              }
            );

          sendWhatsAppNotification({
            orderId:
              order.id,

            customerName,

            totalAmount,

            items:
              whatsappItems,
          });

          clearOrder();

          alert(
            isEnglish
              ? "Order submitted successfully!"
              : "订单提交成功！"
          );

          return true;
        } catch (
          error: any
        ) {
          console.error(
            "Error submitting order:",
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
            isEnglish
              ? `Error submitting order: ${
                  error?.message ||
                  "Unknown database error"
                }`
              : `提交订单时出错：${
                  error?.message ||
                  "未知数据库错误"
                }`
          );

          return false;
        } finally {
          setIsSubmitting(
            false
          );
        }
      },
      [
        selectedProducts,
        customerName,
        customerPhone,
        customerAddress,
        clearOrder,
      ]
    );

  const value =
    useMemo<CartContextType>(
      () => ({
        selectedProducts,

        customerName,
        customerPhone,
        customerAddress,

        isSubmitting,
        isOrderPanelOpen,

        setIsOrderPanelOpen,

        setCustomerName,
        setCustomerPhone,
        setCustomerAddress,

        addToOrder,
        updateQuantity,
        replaceCartItem,
        clearOrder,
        replaceOrder,
        submitOrder,
      }),
      [
        selectedProducts,

        customerName,
        customerPhone,
        customerAddress,

        isSubmitting,
        isOrderPanelOpen,

        addToOrder,
        updateQuantity,
        replaceCartItem,
        clearOrder,
        replaceOrder,
        submitOrder,
      ]
    );

  return (
    <OrderContext.Provider
      value={value}
    >
      {children}
    </OrderContext.Provider>
  );
}

export function useOrder(): UseOrderReturn {
  const context =
    useContext(
      OrderContext
    );

  if (!context) {
    throw new Error(
      "useOrder must be used within a CartProvider"
    );
  }

  return context;
}

type CartNavContext = {
  cartCount: number;
  isOrderPanelOpen: boolean;

  setIsOrderPanelOpen: React.Dispatch<
    React.SetStateAction<boolean>
  >;
};

export function useCart(): CartNavContext {
  const context =
    useContext(
      OrderContext
    );

  if (!context) {
    throw new Error(
      "useCart must be used within a CartProvider"
    );
  }

  const cartCount =
    useMemo(
      () =>
        context.selectedProducts.reduce(
          (
            total,
            item
          ) =>
            total +
            item.quantity,
          0
        ),
      [
        context.selectedProducts,
      ]
    );

  return {
    cartCount,

    isOrderPanelOpen:
      context.isOrderPanelOpen,

    setIsOrderPanelOpen:
      context.setIsOrderPanelOpen,
  };
}