"use client";

import dynamic from "next/dynamic";
import ApprovalGate from "@/app/components/ApprovalGate";
import GlobalOrderPanel from "@/app/components/GlobalOrderPanel";
import CartProvider from "@/app/context/CartContext";

const BottomNav = dynamic(
  () => import("@/app/components/BottomNav"),
  {
    ssr: false,
  }
);

export default function CustomerChrome({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CartProvider>
      <ApprovalGate>
        <div className="min-h-screen bg-gray-50 pb-20">
          {children}
          <BottomNav />
          <GlobalOrderPanel />
        </div>
      </ApprovalGate>
    </CartProvider>
  );
}
