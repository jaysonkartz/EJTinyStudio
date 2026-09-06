"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingCart, Package, User } from "lucide-react";
import { useCart } from "@/app/context/CartContext";
import { useAccountMenu } from "@/app/context/AccountMenuContext";
import { useTranslations } from "next-intl";

const HIDE_ON_PREFIXES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/pending-approval",
  "/dashboard",
  "/management",
  "/pricing-management",
];

export default function BottomNav() {
  const pathname = usePathname();
  const { cartCount } = useCart();
  const { openAccountMenu, isMenuOpen } = useAccountMenu();
  const t = useTranslations("Navigation");

  const items: Array<{
    key: "products" | "cart" | "orders" | "me";
    href?: string;
    label: string;
    Icon: typeof Home;
    badge?: number;
    onClick?: () => void;
  }> = [
    { key: "products", href: "/", label: t("products"), Icon: Home },
    {
      key: "cart",
      href: "/cart",
      label: t("cart"),
      Icon: ShoppingCart,
      badge: cartCount,
    },
    {
      key: "orders",
      href: "/order-history",
      label: t("orders"),
      Icon: Package,
    },
    { key: "me", label: t("profile"), Icon: User, onClick: openAccountMenu },
  ];

  const shouldHide = HIDE_ON_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );

  if (shouldHide) return null;

  return (
    <nav className="fixed bottom-0 left-1/2 z-50 h-16 w-full max-w-md -translate-x-1/2 rounded-t-2xl border-t bg-white/95 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-white/80 md:hidden">
      <div className="h-full w-full px-3">
        <div className="grid h-full grid-cols-4 items-center">
          {items.map(({ key, href, label, Icon, badge, onClick }) => {
            const active = onClick
              ? isMenuOpen ||
                pathname === "/customer-details" ||
                pathname.startsWith("/customer-details/")
              : href === "/"
                ? pathname === "/"
                : Boolean(href) &&
                  (pathname === href || pathname.startsWith(href + "/"));

            const className =
              "flex flex-col items-center justify-center gap-1 text-[11px] text-gray-600";

            const content = (
              <>
                <span className="relative">
                  <Icon
                    className={active ? "h-5 w-5 text-blue-600" : "h-5 w-5"}
                  />
                  {key === "cart" && badge && badge > 0 ? (
                    <span className="absolute -right-3 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] text-white">
                      {badge > 99 ? "99+" : badge}
                    </span>
                  ) : null}
                </span>
                <span className={active ? "font-medium text-blue-600" : ""}>
                  {label}
                </span>
              </>
            );

            if (onClick) {
              return (
                <button
                  key={key}
                  className={className}
                  type="button"
                  onClick={onClick}
                >
                  {content}
                </button>
              );
            }

            return (
              <Link key={key} href={href!} className={className}>
                {content}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
