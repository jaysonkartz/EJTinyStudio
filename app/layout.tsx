import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/app/components/Header";
import { AccountMenuProvider } from "@/app/context/AccountMenuContext";
import { LanguageProvider } from "@/app/context/LanguageContext";
import IntlProvider from "@/app/context/IntlProvider";

const inter = Inter({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sandy POS",
  description: "Point of Sale System",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <LanguageProvider>
          <IntlProvider>
            <AccountMenuProvider>
              <div className="min-h-screen bg-gray-50">
                <Header />

                <main className="mx-auto w-full max-w-7xl px-3 py-3 pb-24 sm:px-6 sm:py-6 sm:pb-6 lg:px-8">
                  {children}
                </main>
              </div>
            </AccountMenuProvider>
          </IntlProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
