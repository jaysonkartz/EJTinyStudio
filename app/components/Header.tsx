"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import TopBarLogin from "./TopBarLogin";
import { useAccountMenu } from "@/app/context/AccountMenuContext";
import { useLanguage } from "@/app/context/LanguageContext";
import { useTranslations } from "next-intl";

export default function Header() {
  const pathname = usePathname();
  const { session, userRole, refreshSession } = useAccountMenu();
  const { toggleLanguage } = useLanguage();
  const t = useTranslations("Admin");
  const isAdminRoute =
    pathname.startsWith("/management") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/pricing-management") ||
    pathname.startsWith("/admin");

  return (
    <header className="sticky top-0 z-50 overflow-visible border-b bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3 md:h-24">
          <Link
            aria-label="Go to homepage"
            className="flex h-full min-w-0 flex-1 items-center transition-opacity hover:opacity-90"
            href="/"
          >
            {/* <Image
              priority
              alt="Hong Guan"
              className="h-12 w-auto max-w-[155px] object-contain sm:max-w-none md:h-20"
              height={100}
              src="/HongGuan_Icon.jpg"
              width={240}
            /> */}
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            {isAdminRoute && (
              <button
                type="button"
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                onClick={toggleLanguage}
              >
                {t("language")}
              </button>
            )}
            <div className="hidden sm:block">
              <TopBarLogin
                session={session}
                userRole={userRole}
                onLoginSuccess={refreshSession}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
