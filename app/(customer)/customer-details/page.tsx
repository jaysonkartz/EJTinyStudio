"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabaseClient";
import { useTranslations } from "next-intl";
import { useLanguage } from "@/app/context/LanguageContext";

type Customer = {
  name: string;
  email: string;
  company_name?: string;
  address: string | null;
  delivery_address?: string;
  phone: string | null;
  status: boolean;
  created_at: string;
};

export default function CustomerDetails() {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editedCustomer, setEditedCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const t = useTranslations("Profile");
  const { isEnglish } = useLanguage();

  const fetchCustomerData = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/");
        return;
      }

      const { data: customerData, error } = await supabase
        .from("customers")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error) throw error;
      setCustomer(customerData);
      setEditedCustomer(customerData);
    } catch (error) {
      console.error("Error fetching customer data:", error);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchCustomerData();
  }, [fetchCustomerData]);

  const handleEdit = () => {
    setEditMode(true);
  };

  const handleCancel = () => {
    setEditMode(false);
    setEditedCustomer(customer);
  };

  const handleSave = async () => {
    if (!editedCustomer) return;

    try {
      setSaving(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const updates = {
        name: editedCustomer.name,
        company_name: editedCustomer.company_name,
        address: editedCustomer.address,
        delivery_address: editedCustomer.delivery_address,
        phone: editedCustomer.phone,
      };

      const { error } = await supabase
        .from("customers")
        .update(updates)
        .eq("user_id", user?.id);

      if (error) throw error;

      setCustomer(editedCustomer);
      setEditMode(false);
      alert(t("updated"));
    } catch (error) {
      console.error("Error updating profile:", error);
      alert(t("updateFailed"));
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field: keyof Customer, value: string | boolean) => {
    if (editedCustomer) {
      setEditedCustomer({ ...editedCustomer, [field]: value });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!customer || !editedCustomer) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800">{t("noData")}</h1>
          <p className="text-gray-600 mt-2">{t("contactSupport")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          {/* Back Button */}
          <button
            className="inline-flex h-12 items-center justify-center rounded-md bg-blue-600 px-5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
            onClick={() => router.push("/")}
          >
            <svg
              className="mr-2 h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>

            {t("back")}
          </button>

          {!editMode ? (
            <button
              className="inline-flex h-12 items-center justify-center rounded-md bg-green-600 px-5 text-sm font-medium text-white shadow-sm transition hover:bg-green-700"
              onClick={handleEdit}
            >
              {t("edit")}
            </button>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                className="inline-flex h-12 items-center justify-center rounded-md border border-gray-300 bg-white px-5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50"
                disabled={saving}
                onClick={handleCancel}
              >
                {t("cancel")}
              </button>

              <button
                className="inline-flex h-12 items-center justify-center rounded-md bg-green-600 px-5 text-sm font-medium text-white shadow-sm transition hover:bg-green-700 disabled:opacity-50"
                disabled={saving}
                onClick={handleSave}
              >
                {saving ? t("saving") : t("save")}
              </button>
            </div>
          )}
        </div>

        <div className="bg-white shadow-xl rounded-lg overflow-hidden">
          <div className="bg-blue-600 px-6 py-4">
            <h1 className="text-2xl font-bold text-white">{t("title")}</h1>
            <p className="text-blue-100 mt-1">
              {t("memberSince", {
                date: new Date(customer.created_at).toLocaleDateString(
                  isEnglish ? "en-SG" : "zh-SG",
                ),
              })}
            </p>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h2 className="text-sm font-medium text-gray-500">
                    {t("personalInformation")}
                  </h2>
                  <div className="mt-2 space-y-3">
                    <div>
                      <p className="text-sm text-gray-500">{t("fullName")}</p>
                      {editMode ? (
                        <input
                          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                          type="text"
                          value={editedCustomer.name}
                          onChange={(e) => handleChange("name", e.target.value)}
                        />
                      ) : (
                        <p className="text-lg font-medium text-gray-900">
                          {customer.name}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">{t("email")}</p>
                      <p className="text-lg font-medium text-gray-900">
                        {customer.email}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">
                        {t("mobileNumber")}
                      </p>
                      {editMode ? (
                        <input
                          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                          type="text"
                          value={editedCustomer.phone ?? ""}
                          onChange={(e) =>
                            handleChange("phone", e.target.value)
                          }
                        />
                      ) : (
                        <p className="text-lg font-medium text-gray-900">
                          {customer.phone}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h2 className="text-sm font-medium text-gray-500">
                    {t("companyInformation")}
                  </h2>
                  <div className="mt-2 space-y-3">
                    <div>
                      <p className="text-sm text-gray-500">
                        {t("companyName")}
                      </p>
                      {editMode ? (
                        <input
                          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                          type="text"
                          value={editedCustomer.company_name ?? ""}
                          onChange={(e) =>
                            handleChange("company_name", e.target.value)
                          }
                        />
                      ) : (
                        <p className="text-lg font-medium text-gray-900">
                          {customer.company_name}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">
                        {t("companyAddress")}
                      </p>
                      {editMode ? (
                        <textarea
                          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                          rows={3}
                          value={editedCustomer.address ?? ""}
                          onChange={(e) =>
                            handleChange("address", e.target.value)
                          }
                        />
                      ) : (
                        <p className="text-lg font-medium text-gray-900 whitespace-pre-line">
                          {customer.address}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h2 className="text-sm font-medium text-gray-500">
                    {t("deliveryInformation")}
                  </h2>
                  <div className="mt-2">
                    <p className="text-sm text-gray-500">
                      {t("deliveryAddress")}
                    </p>
                    {editMode ? (
                      <textarea
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                        rows={3}
                        value={editedCustomer.delivery_address ?? ""}
                        onChange={(e) =>
                          handleChange("delivery_address", e.target.value)
                        }
                      />
                    ) : (
                      <p className="text-lg font-medium text-gray-900 whitespace-pre-line">
                        {customer.delivery_address}
                      </p>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h2 className="text-sm font-medium text-gray-500">
                    {t("accountDetails")}
                  </h2>
                  <div className="mt-2 space-y-3">
                    <div>
                      <p className="text-sm text-gray-500">
                        {t("accountStatus")}
                      </p>
                      <p className="text-lg font-medium text-gray-900">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            customer.status
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {customer.status ? t("active") : t("inactive")}
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">
                        {t("memberSinceLabel")}
                      </p>
                      <p className="text-lg font-medium text-gray-900">
                        {new Date(customer.created_at).toLocaleDateString(
                          isEnglish ? "en-SG" : "zh-SG",
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
