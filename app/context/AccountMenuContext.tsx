"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import CustomerLoginModal from "@/app/components/CustomerLoginModal";
import { supabase } from "@/app/lib/supabaseClient";
import { performLogoutWithReload } from "@/app/utils/logout";
import { useTranslations } from "next-intl";

type AccountMenuContextValue = {
  session: Session | null;
  user: User | null;
  userRole: string;
  customerName: string;
  isMenuOpen: boolean;
  openAccountMenu: () => void;
  closeAccountMenu: () => void;
  openLoginModal: () => void;
  refreshSession: () => Promise<void>;
};

const AccountMenuContext = createContext<AccountMenuContextValue | null>(null);

const isAbortError = (error: unknown): boolean => {
  if (!error) return false;
  const maybeError = error as { name?: string; message?: string };
  const message = String(maybeError.message || "");
  return (
    maybeError.name === "AbortError" || message.includes("signal is aborted")
  );
};

export function AccountMenuProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const t = useTranslations("Header");

  const loadUserRole = useCallback(async (userId?: string) => {
    if (!userId) {
      setUserRole("");
      return;
    }

    const { data: userData } = await supabase
      .from("users")
      .select("role")
      .eq("id", userId)
      .single();
    setUserRole(userData?.role || "");
  }, []);

  const loadCustomerName = useCallback(async (email?: string | null) => {
    if (!email) {
      setCustomerName("");
      return;
    }

    const { data: customerData } = await supabase
      .from("customers")
      .select("name")
      .eq("email", email)
      .single();

    if (customerData?.name) {
      setCustomerName(customerData.name);
    } else {
      setCustomerName(email.split("@")[0] || "User");
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const {
        data: { session: nextSession },
        error,
      } = await supabase.auth.getSession();

      if (error) throw error;

      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      await loadUserRole(nextSession?.user?.id);
      await loadCustomerName(nextSession?.user?.email);
    } catch (error) {
      if (!isAbortError(error)) {
        console.error("AccountMenu: Failed to refresh session:", error);
      }
      setSession(null);
      setUser(null);
      setUserRole("");
      setCustomerName("");
    }
  }, [loadCustomerName, loadUserRole]);

  useEffect(() => {
    refreshSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, nextSession: Session | null) => {
        setSession(nextSession);
        setUser(nextSession?.user ?? null);
        loadUserRole(nextSession?.user?.id);
        loadCustomerName(nextSession?.user?.email);
      },
    );

    return () => subscription.unsubscribe();
  }, [loadCustomerName, loadUserRole, refreshSession]);

  const openLoginModal = useCallback(() => {
    setIsMenuOpen(false);
    setIsLoginOpen(true);
  }, []);

  const openAccountMenu = useCallback(() => {
    if (!user) {
      setIsLoginOpen(true);
      return;
    }
    setIsMenuOpen(true);
  }, [user]);

  const closeAccountMenu = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      setIsMenuOpen(false);
      setUser(null);
      setUserRole("");
      setCustomerName("");
      await performLogoutWithReload();
    } catch (error) {
      console.error("Error during sign out:", error);
      setUser(null);
      setUserRole("");
      setCustomerName("");
      setIsMenuOpen(false);
      router.replace("/");
    }
  }, [router]);

  const value = useMemo<AccountMenuContextValue>(
    () => ({
      session,
      user,
      userRole,
      customerName,
      isMenuOpen,
      openAccountMenu,
      closeAccountMenu,
      openLoginModal,
      refreshSession,
    }),
    [
      session,
      user,
      userRole,
      customerName,
      isMenuOpen,
      openAccountMenu,
      closeAccountMenu,
      openLoginModal,
      refreshSession,
    ],
  );

  return (
    <AccountMenuContext.Provider value={value}>
      {children}

      {isMenuOpen && user ? (
        <div className="fixed inset-0 z-[70] md:hidden">
          <button
            aria-label={t("closeAccountMenu")}
            className="absolute inset-0 bg-black/40"
            type="button"
            onClick={closeAccountMenu}
          />
          <div className="absolute bottom-0 left-1/2 w-full max-w-md -translate-x-1/2 rounded-t-2xl bg-white shadow-xl">
            <div className="px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-gray-300" />
              <div className="border-b border-gray-200 px-1 pb-3 text-sm text-gray-700">
                {t("welcome")}
                <br />
                <span className="font-medium">
                  {customerName || user.email?.split("@")[0]}
                </span>
              </div>

              {userRole === "ADMIN" && (
                <button
                  className="block w-full px-1 py-3 text-left text-sm text-gray-700 hover:bg-gray-50"
                  type="button"
                  onClick={() => {
                    closeAccountMenu();
                    router.push("/management/dashboard");
                  }}
                >
                  {t("managementPortal")}
                </button>
              )}

              <button
                className="block w-full px-1 py-3 text-left text-sm text-gray-700 hover:bg-gray-50"
                type="button"
                onClick={() => {
                  closeAccountMenu();
                  router.push("/customer-details");
                }}
              >
                {t("viewProfile")}
              </button>

              <button
                className="block w-full px-1 py-3 text-left text-sm text-gray-700 hover:bg-gray-50"
                type="button"
                onClick={handleSignOut}
              >
                {t("signOut")}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <CustomerLoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onLoginSuccess={() => {
          refreshSession();
          setIsLoginOpen(false);
        }}
      />
    </AccountMenuContext.Provider>
  );
}

export function useAccountMenu() {
  const ctx = useContext(AccountMenuContext);
  if (!ctx) {
    throw new Error("useAccountMenu must be used within AccountMenuProvider");
  }
  return ctx;
}
