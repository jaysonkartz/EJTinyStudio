"use client";

import { PowerIcon, LanguageIcon } from "@heroicons/react/24/outline";

import NavLinks from "@/app/ui/admin_dashboard/nav-links";
import CompanyLogo from "@/app/ui/company-logo";
import { useTranslations } from "next-intl";
import { useLanguage } from "@/app/context/LanguageContext";

export default function SideNav() {
  const t = useTranslations("Admin");
  const { toggleLanguage } = useLanguage();
  return (
    <div className="flex h-full flex-col px-3 py-4 md:px-2">
      <div className="mb-2 flex min-h-[130px] items-center justify-center rounded-md bg-yellow-800 p-3 md:min-h-[160px]">
        {/* <CompanyLogo /> */}
      </div>
      <div className="flex flex-wrap flex-row justify-between space-x-2 md:flex-col md:space-x-0 md:space-y-2">
        <NavLinks />
        <button
          type="button"
          onClick={toggleLanguage}
          className="flex h-[48px] w-full items-center justify-center gap-2 rounded-md bg-gray-50 p-3 text-sm font-medium hover:bg-sky-100 hover:text-blue-600 md:justify-start md:p-2 md:px-3"
        >
          <LanguageIcon className="w-6" />
          <span className="hidden md:block">{t("language")}</span>
        </button>
        <div className="hidden h-auto w-full flex-wrap rounded-md bg-gray-50 md:block" />
        <form>
          <button className="flex h-[48px] w-full flex-wrap items-center justify-center gap-2 rounded-md bg-gray-50 p-3 text-sm font-medium hover:bg-sky-100 hover:text-blue-600 md:flex-none md:justify-start md:p-2 md:px-3">
            <PowerIcon className="w-6" />
            <div className="hidden md:block">{t("signOut")}</div>
          </button>
        </form>
      </div>
    </div>
  );
}
