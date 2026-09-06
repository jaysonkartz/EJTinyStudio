"use client";

import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh.json";
import { useLanguage } from "@/app/context/LanguageContext";

export default function IntlProvider({ children }: { children: ReactNode }) {
  const { isEnglish } = useLanguage();
  const locale = isEnglish ? "en" : "zh";

  return (
    <NextIntlClientProvider
      key={locale}
      locale={locale}
      messages={isEnglish ? enMessages : zhMessages}
      timeZone="Asia/Singapore"
    >
      {children}
    </NextIntlClientProvider>
  );
}
