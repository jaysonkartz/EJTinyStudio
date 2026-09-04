"use client";

import { useState, useCallback, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import SignupModal from "@/app/components/SignupModal";
import ProductPhotoEditor from "@/app/components/ProductPhotoEditor";

import { LoadingSkeleton } from "@/app/components/LoadingSkeleton";
import { ErrorState } from "@/app/components/ErrorState";
import { NoResults } from "@/app/components/NoResults";
import { LanguageToggle } from "@/app/components/LanguageToggle";
import { SearchBar } from "@/app/components/SearchBar";
import { CategoryBrowse } from "@/app/components/CategoryBrowse";
import { SearchResultsInfo } from "@/app/components/SearchResultsInfo";
import { ProductGrid } from "@/app/components/ProductGrid";
import { FloatingOrderButton } from "@/app/components/FloatingOrderButton";
import { ScrollToTop } from "@/app/components/ScrollToTop";

import { useSession } from "@/app/hooks/useSession";
import { useProducts } from "@/app/hooks/useProducts";
import { useOrder } from "@/app/hooks/useOrder";
import { useCountries } from "@/app/hooks/useCountries";
import { usePhotoEditor } from "@/app/hooks/usePhotoEditor";
import { useScroll } from "@/app/hooks/useScroll";
import { useWhatsApp } from "@/app/hooks/useWhatsApp";
import { useAccountMenu } from "@/app/context/AccountMenuContext";
import { useLanguage } from "@/app/context/LanguageContext";
import { useTranslations } from "next-intl";
import { revalidateCustomerHome } from "@/app/actions/revalidate-customer";
import { FORCE_LOADING_RESET_DELAY } from "@/app/constants/app-constants";

import type { Product, SelectedOptions } from "@/app/types/product";
import { OrderReviewData } from "@/app/types/common";

const REORDER_PAYLOAD_KEY = "reorder_payload_v2";

function HomeContent({
  selectedCategory,
  setSelectedCategory,
  isEnglish,
  setIsEnglish,
  isOrderPanelOpen,
  setIsOrderPanelOpen,
  isSignupModalOpen,
  setIsSignupModalOpen,
  isLoggingIn,
  setIsLoggingIn,
  selectedOptions,
  setSelectedOptions,
  reviewData,
  setReviewData,
  session,
  userRole,
  sessionLoading,
  isSessionValid,
  forceRefreshSession,
  products,
  loading,
  error,
  productGroups,
  setProducts,
  refetchProducts,
  searchTerm,
  handleSearchChange,
  handleClearSearch,
  countryMap,
  showScrollTop,
  scrollToTop,
  handleCustomerService,
  sendWhatsAppNotification,
  isPhotoEditorOpen,
  selectedProductForPhoto,
  openPhotoEditor,
  closePhotoEditor,
  handleImageUpdate,
  selectedProducts,
  customerName,
  customerPhone,
  customerAddress,
  isSubmitting,
  setCustomerName,
  setCustomerPhone,
  setCustomerAddress,
  addToOrder,
  updateOrderQuantity,
  clearOrder,
  replaceOrder,
  submitOrder,
}: any) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const headerT = useTranslations("Header");
  const { user } = useAccountMenu();
  const [hasMounted, setHasMounted] = useState(false);
  const [reorderedProductIds, setReorderedProductIds] = useState<number[]>([]);
  const [reorderSourceOrderId, setReorderSourceOrderId] = useState<string | null>(null);
  const [showReorderBanner, setShowReorderBanner] = useState(false);
  const [pendingOpenReorderCart, setPendingOpenReorderCart] = useState(false);
  const [hasReordered, setHasReordered] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);
  useEffect(() => {
    if (typeof window === "undefined") return;

    const url = new URL(window.location.href);
    const shouldReorder = url.searchParams.get("reorder") === "true";

    if (!shouldReorder || hasReordered) return;

    const raw = localStorage.getItem(REORDER_PAYLOAD_KEY);
    if (!raw) return;

    try {
      const payload = JSON.parse(raw);

      if (!payload?.items || payload.items.length === 0) return;

      setTimeout(() => {
        replaceOrder({
          selectedProducts: payload.items,
          customerName: payload.customerName,
          customerPhone: payload.customerPhone,
          customerAddress: payload.customerAddress,
        });

        setCustomerName(payload.customerName || "");
        setCustomerPhone(payload.customerPhone || "");
        setCustomerAddress(payload.customerAddress || "");

        setIsOrderPanelOpen(true);

        setHasReordered(true);
      }, 100);
    } catch (e) {
      console.error("❌ reorder parse failed", e);
    }
  }, [
    replaceOrder,
    hasReordered,
    setCustomerAddress,
    setCustomerName,
    setCustomerPhone,
    setIsOrderPanelOpen,
  ]);

  useEffect(() => {
    const reorderParam = searchParams.get("reorder");

    if (reorderParam === "true" && typeof window !== "undefined") {
      try {
        const payloadRaw = localStorage.getItem(REORDER_PAYLOAD_KEY);

        if (!payloadRaw) return;

        const payload = JSON.parse(payloadRaw);

        if (!payload?.items?.length) return;

        replaceOrder({
          selectedProducts: payload.items,
          customerName: payload.customerName || "",
          customerPhone: payload.customerPhone || "",
          customerAddress: payload.customerAddress || "",
        });

        setReorderedProductIds(payload.items.map((x: any) => x.product.id));
        setReorderSourceOrderId(payload.sourceOrderId || null);
        setShowReorderBanner(true);
        setPendingOpenReorderCart(true);

        localStorage.removeItem(REORDER_PAYLOAD_KEY);

        if (typeof window !== "undefined") {
          const url = new URL(window.location.href);
          url.searchParams.delete("order");
          url.searchParams.delete("reorder");
          window.history.replaceState({}, "", url.toString());
        }

        const bannerTimer = setTimeout(() => setShowReorderBanner(false), 5000);
        const highlightTimer = setTimeout(() => setReorderedProductIds([]), 8000);

        return () => {
          clearTimeout(bannerTimer);
          clearTimeout(highlightTimer);
        };
      } catch (err) {
        console.error("Failed to restore reorder payload:", err);
      }
    }
  }, [searchParams, replaceOrder]);

  useEffect(() => {
    if (pendingOpenReorderCart && selectedProducts.length > 0) {
      setIsOrderPanelOpen(true);
      setPendingOpenReorderCart(false);
    }
  }, [pendingOpenReorderCart, selectedProducts, setIsOrderPanelOpen]);

  useEffect(() => {
    const orderParam = searchParams.get("order");
    if (
      orderParam === "true" &&
      selectedProducts.length > 0 &&
      searchParams.get("reorder") !== "true"
    ) {
      setIsOrderPanelOpen(true);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.delete("order");
        window.history.replaceState({}, "", url.toString());
      }
    }
  }, [searchParams, selectedProducts.length, setIsOrderPanelOpen]);

  const handleCategorySelect = useCallback(
    (categoryId: string) => {
      setSelectedCategory(categoryId);
      if (typeof window === "undefined" || categoryId === "all") return;

      window.requestAnimationFrame(() => {
        document
          .getElementById(`category-section-${categoryId}`)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    },
    [setSelectedCategory]
  );

  const handleOptionChange = useCallback(
    (title: string, type: "variation" | "countryId" | "weight", value: string) => {
      setSelectedOptions((prev: SelectedOptions) => ({
        ...prev,
        [title]: {
          ...prev[title],
          [type]: value,
        },
      }));
    },
    [setSelectedOptions]
  );

  const handleSubmitOrder = useCallback(
    async (reviewData?: OrderReviewData) => {
      const success = await submitOrder(session, isEnglish, sendWhatsAppNotification, reviewData);
      if (success) {
        setIsOrderPanelOpen(false);
        setReviewData(null);
        setReorderedProductIds([]);
        setReorderSourceOrderId(null);
      }
    },
    [submitOrder, session, isEnglish, sendWhatsAppNotification, setIsOrderPanelOpen, setReviewData]
  );

  const handleImageUpdateCallback = useCallback(
    (productId: number, imageUrl: string) => handleImageUpdate(productId, imageUrl, setProducts),
    [handleImageUpdate, setProducts]
  );

  const handleLoginSuccess = useCallback(async () => {
    try {
      setIsLoggingIn(true);
      setIsSignupModalOpen(false);
      await new Promise((resolve) => setTimeout(resolve, 500));
      await forceRefreshSession();
    } finally {
      setIsLoggingIn(false);
    }
  }, [forceRefreshSession, setIsLoggingIn, setIsSignupModalOpen]);

  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const isLoading = loading || sessionLoading;

  useEffect(() => {
    const timeout = setTimeout(() => setIsInitialLoad(false), FORCE_LOADING_RESET_DELAY);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if ((products?.length ?? 0) > 0 || error || !sessionLoading) setIsInitialLoad(false);
  }, [products, error, sessionLoading]);

  if (isLoading && isInitialLoad) return <LoadingSkeleton />;

  if (error) {
    return (
      <ErrorState error={error} isEnglish={isEnglish} onRetry={() => window.location.reload()} />
    );
  }

  return (
    <div className="w-full">
      {/* Mobile home: language + search replace the shared logo header */}
      <div className="sticky top-16 z-40 -mx-3 -mt-3 border-b border-gray-200 bg-white/95 px-3 py-2.5 backdrop-blur supports-[backdrop-filter]:bg-white/80 sm:-mx-6 md:hidden">
        <div className="flex items-center gap-2">
          <LanguageToggle isEnglish={isEnglish} onToggle={() => setIsEnglish(!isEnglish)} />
          <div className="min-w-0 flex-1">
            <SearchBar
              isEnglish={isEnglish}
              searchTerm={searchTerm}
              onClearSearch={handleClearSearch}
              onSearchChange={handleSearchChange}
            />
          </div>
          {hasMounted && user ? (
            <button
              className="inline-flex shrink-0 items-center rounded-md border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50"
              type="button"
              onClick={() => router.push("/order-history")}
            >
              {headerT("purchaseAgain")}
            </button>
          ) : null}
        </div>
      </div>

      {/* Desktop: keep search under the logo header (no category dropdown) */}
      <div className="sticky top-14 z-40 hidden border-b border-gray-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 md:block">
        <div className="w-full px-0 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <LanguageToggle isEnglish={isEnglish} onToggle={() => setIsEnglish(!isEnglish)} />
            <div className="min-w-[160px] flex-1">
              <SearchBar
                isEnglish={isEnglish}
                searchTerm={searchTerm}
                onClearSearch={handleClearSearch}
                onSearchChange={handleSearchChange}
              />
            </div>
          </div>
        </div>
      </div>

      {showReorderBanner && (
        <div className="mx-auto mt-3 max-w-6xl px-0 sm:px-0">
          <div className="animate-[fadeIn_0.35s_ease-out] rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-green-800 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold">
                  {isEnglish ? "Order restored to cart" : "订单已重新加入购物车"}
                </div>
                <div className="text-sm text-green-700">
                  {isEnglish
                    ? `Items from Order #${reorderSourceOrderId ?? ""} are ready for review.`
                    : `订单 #${reorderSourceOrderId ?? ""} 的商品已加入购物车。`}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-green-700 shadow-sm hover:bg-green-100"
                  type="button"
                  onClick={() => setIsOrderPanelOpen(true)}
                >
                  {isEnglish ? "Review Now" : "立即查看"}
                </button>

                <button
                  className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-green-700 shadow-sm hover:bg-green-100"
                  type="button"
                  onClick={() => setShowReorderBanner(false)}
                >
                  {isEnglish ? "Dismiss" : "关闭"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="w-full py-4 pb-24">
        <CategoryBrowse
          isEnglish={isEnglish}
          selectedCategory={selectedCategory}
          onCategorySelect={handleCategorySelect}
        />

        {searchTerm && (
          <SearchResultsInfo
            isEnglish={isEnglish}
            resultsCount={productGroups.length}
            searchTerm={searchTerm}
          />
        )}

        <ProductGrid
          countryMap={countryMap}
          isEnglish={isEnglish}
          isLoggingIn={isLoggingIn}
          isSessionValid={isSessionValid}
          productGroups={productGroups}
          reorderedProductIds={reorderedProductIds}
          selectedOptions={selectedOptions}
          selectedProducts={selectedProducts}
          userRole={userRole}
          onAddToOrder={addToOrder}
          onCustomerService={handleCustomerService}
          onOpenPhotoEditor={openPhotoEditor}
          onOpenSignupModal={() => setIsSignupModalOpen(true)}
          onOptionChange={handleOptionChange}
          onUpdateQuantity={updateOrderQuantity}
        />

        {productGroups.length === 0 && !loading && !isInitialLoad && (
          <NoResults isEnglish={isEnglish} />
        )}

        {productGroups.length === 0 && !loading && isInitialLoad && (
          <div className="py-8 text-center">
            <p className="mb-4 text-gray-500">
              {isEnglish ? "Loading products..." : "正在加载产品..."}
            </p>
            <button
              className="rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
              onClick={() => window.location.reload()}
            >
              {isEnglish ? "Refresh Page" : "刷新页面"}
            </button>
          </div>
        )}
      </div>

      <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+6rem)] right-4 z-50 flex flex-col items-end gap-3">
        {selectedProducts.length > 0 && (
          <FloatingOrderButton
            isEnglish={isEnglish}
            selectedProductsCount={selectedProducts.length}
            onClick={() => setIsOrderPanelOpen(true)}
          />
        )}
        <ScrollToTop show={showScrollTop} onClick={scrollToTop} />
      </div>

      <SignupModal
        isOpen={isSignupModalOpen}
        onClose={() => setIsSignupModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {selectedProductForPhoto && (
        <ProductPhotoEditor
          currentImageUrl={selectedProductForPhoto.image_url}
          isOpen={isPhotoEditorOpen}
          productId={selectedProductForPhoto.id}
          productName={selectedProductForPhoto.Product}
          onClose={() => {
            closePhotoEditor();
          }}
          onImageUpdate={(imageUrl: string) =>
            handleImageUpdateCallback(selectedProductForPhoto.id, imageUrl)
          }
          onRefetchProducts={async () => {
            await refetchProducts();
            await revalidateCustomerHome();
          }}
        />
      )}
    </div>
  );
}

export default function HomePageClient({ initialProducts }: { initialProducts?: Product[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const {
  isEnglish,
  setIsEnglish,
  toggleLanguage,
} = useLanguage();

  const [isSignupModalOpen, setIsSignupModalOpen] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<SelectedOptions>({});
  const [reviewData, setReviewData] = useState<{
    remarks: string;
    purchaseOrder: string;
    uploadedFiles: File[];
  } | null>(null);

  const {
    session,
    userRole,
    isLoading: sessionLoading,
    isSessionValid,
    forceRefreshSession,
  } = useSession();

  const productOptions = initialProducts !== undefined ? { initialProducts } : undefined;

  const {
    products,
    loading,
    error,
    productGroups,
    setProducts,
    refetchProducts,
    searchTerm,
    handleSearchChange,
    handleClearSearch,
  } = useProducts(selectedCategory, isEnglish, session, productOptions);

  const { countryMap } = useCountries();
  const { showScrollTop, scrollToTop } = useScroll();
  const { handleCustomerService, sendWhatsAppNotification } = useWhatsApp();

  const {
    isPhotoEditorOpen,
    selectedProductForPhoto,
    openPhotoEditor,
    closePhotoEditor,
    handleImageUpdate,
  } = usePhotoEditor();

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
    addToOrder,
    updateQuantity: updateOrderQuantity,
    clearOrder,
    replaceOrder,
    submitOrder,
  } = useOrder();

  /** After first auth resolution, clear cart only when user id changes (logout, login, or account switch). */
  const resolvedUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (sessionLoading) return;

    const userId = session?.user?.id ?? null;

    if (resolvedUserIdRef.current === undefined) {
      resolvedUserIdRef.current = userId;
      return;
    }

    const prev = resolvedUserIdRef.current;
    if (prev !== userId) {
      clearOrder();
      setIsOrderPanelOpen(false);
      resolvedUserIdRef.current = userId;
    }
  }, [session, sessionLoading, clearOrder, setIsOrderPanelOpen]);

  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <HomeContent
        addToOrder={addToOrder}
        clearOrder={clearOrder}
        closePhotoEditor={closePhotoEditor}
        countryMap={countryMap}
        customerAddress={customerAddress}
        customerName={customerName}
        customerPhone={customerPhone}
        error={error}
        forceRefreshSession={forceRefreshSession}
        handleClearSearch={handleClearSearch}
        handleCustomerService={handleCustomerService}
        handleImageUpdate={handleImageUpdate}
        handleSearchChange={handleSearchChange}
        isEnglish={isEnglish}
        isLoggingIn={isLoggingIn}
        isOrderPanelOpen={isOrderPanelOpen}
        isPhotoEditorOpen={isPhotoEditorOpen}
        isSessionValid={isSessionValid}
        isSignupModalOpen={isSignupModalOpen}
        isSubmitting={isSubmitting}
        loading={loading}
        openPhotoEditor={openPhotoEditor}
        productGroups={productGroups}
        products={products}
        refetchProducts={refetchProducts}
        replaceOrder={replaceOrder}
        reviewData={reviewData}
        scrollToTop={scrollToTop}
        searchTerm={searchTerm}
        selectedCategory={selectedCategory}
        selectedOptions={selectedOptions}
        selectedProductForPhoto={selectedProductForPhoto}
        selectedProducts={selectedProducts}
        sendWhatsAppNotification={sendWhatsAppNotification}
        session={session}
        sessionLoading={sessionLoading}
        setCustomerAddress={setCustomerAddress}
        setCustomerName={setCustomerName}
        setCustomerPhone={setCustomerPhone}
        setIsEnglish={setIsEnglish}
        setIsLoggingIn={setIsLoggingIn}
        setIsOrderPanelOpen={setIsOrderPanelOpen}
        setIsSignupModalOpen={setIsSignupModalOpen}
        setProducts={setProducts}
        setReviewData={setReviewData}
        setSelectedCategory={setSelectedCategory}
        setSelectedOptions={setSelectedOptions}
        showScrollTop={showScrollTop}
        submitOrder={submitOrder}
        updateOrderQuantity={updateOrderQuantity}
        userRole={userRole}
      />
    </Suspense>
  );
}
