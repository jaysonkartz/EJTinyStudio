"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import TopBarLogin from "./TopBarLogin";
import { useAccountMenu } from "@/app/context/AccountMenuContext";

export default function Header() {
  const pathname = usePathname();
  const { session, userRole, refreshSession } = useAccountMenu();
  const isHome = pathname === "/";

  return (
    <header
      className={`sticky top-0 z-50 border-b bg-white/95 shadow-sm backdrop-blur ${
        isHome ? "hidden md:block" : ""
      }`}
    >
      <div className="mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between gap-3">
          <Link
            aria-label="Go to homepage"
            className="flex items-center gap-2 transition-opacity hover:opacity-90"
            href="/"
          >
            <Image
              priority
              alt="Hong Guan"
              className="rounded-lg"
              height={50}
              src="/HongGuan_Icon.jpg"
              width={80}
            />
          </Link>

          <div className="flex items-center gap-2">
            <TopBarLogin
              session={session}
              userRole={userRole}
              onLoginSuccess={refreshSession}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
