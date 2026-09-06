"use client";

import {
  UserGroupIcon,
  CurrencyDollarIcon,
  CalendarDaysIcon,
  LightBulbIcon,
  PuzzlePieceIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { useTranslations } from "next-intl";

const links = [
  {
    key: "pricing",
    href: "/pricing-management",
    icon: CurrencyDollarIcon,
  },
  {
    key: "orders",
    href: "/management/orders",
    icon: CalendarDaysIcon,
  },
  {
    key: "management",
    href: "/management/dashboard",
    icon: LightBulbIcon,
  },
  {
    key: "products",
    href: "/management/products",
    icon: PuzzlePieceIcon,
  },
  { key: "countries", href: "/management/countries", icon: UserGroupIcon },
] as const;

export default function NavLinks() {
  const pathname = usePathname();
  const t = useTranslations("Admin.nav");

  return (
    <>
      {links.map((link) => {
        const LinkIcon = link.icon;

        return (
          <Link
            key={link.key}
            className={clsx(
              "flex h-[48px] flex-wrap items-center justify-center gap-2 rounded-md bg-gray-50 p-3 text-sm font-medium hover:bg-sky-100 hover:text-blue-600 md:flex-none md:justify-start md:p-2 md:px-3",
              {
                "bg-sky-100 text-blue-600": pathname === link.href,
              },
            )}
            href={link.href}
          >
            <LinkIcon className="w-6" />
            <p className="hidden md:block">{t(link.key)}</p>
          </Link>
        );
      })}
    </>
  );
}
