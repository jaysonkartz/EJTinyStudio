"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { supabase } from "@/app/lib/supabaseClient";
import { USER_ROLES } from "@/app/constants/app-constants";

export default function SignupPage() {
  const router = useRouter();
  const t = useTranslations("Auth");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    company_name: "",
    address: "",
    phone: "",
    customer_code: "",
    whatsapp_notifications: true, // Default to opt-in
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [postalCodeError, setPostalCodeError] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [resolvedPostalCode, setResolvedPostalCode] = useState("");
  const [isSearchingPostalCode, setIsSearchingPostalCode] = useState(false);
  const [unitNumber, setUnitNumber] = useState("");
  const [addressSource, setAddressSource] = useState<
    "manual" | "postal" | "geolocation"
  >("manual");

  const getPasswordStrength = (
    password: string,
  ): {
    strength: "weak" | "medium" | "strong";
    score: number;
    feedback: string;
  } => {
    if (!password) {
      return { strength: "weak", score: 0, feedback: "" };
    }

    let score = 0;
    const feedback: string[] = [];

    if (password.length >= 8) score += 1;
    else feedback.push(t("passwordNeedMinLength"));

    if (password.length >= 12) score += 1;

    if (/[a-z]/.test(password)) score += 1;
    else feedback.push(t("passwordNeedLowercase"));

    if (/[A-Z]/.test(password)) score += 1;
    else feedback.push(t("passwordNeedUppercase"));

    if (/[0-9]/.test(password)) score += 1;
    else feedback.push(t("passwordNeedNumber"));

    if (/[^a-zA-Z0-9]/.test(password)) score += 1;
    else feedback.push(t("passwordNeedSpecial"));

    let strength: "weak" | "medium" | "strong";
    if (score <= 2) {
      strength = "weak";
    } else if (score <= 4) {
      strength = "medium";
    } else {
      strength = "strong";
    }

    return {
      strength,
      score,
      feedback:
        feedback.length > 0
          ? t("passwordAdd", { items: feedback.slice(0, 2).join(", ") })
          : "",
    };
  };

  const passwordStrength = useMemo(
    () => getPasswordStrength(formData.password),
    [formData.password, t],
  );

  const getCurrentLocation = async () => {
    setIsGettingLocation(true);
    setLocationError("");

    if (!navigator.geolocation) {
      setLocationError(t("errors.geolocationUnsupported"));
      setIsGettingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
            {
              headers: {
                "User-Agent": "SandyPOS/1.0", // Required by Nominatim
              },
            },
          );

          if (!response.ok) {
            throw new Error("Failed to get address from coordinates");
          }

          const data = await response.json();

          if (data && data.display_name) {
            setFormData((prev) => ({
              ...prev,
              address: data.display_name,
            }));
            setAddressSource("geolocation");
            setLocationError("");
          } else {
            throw new Error("Could not determine address from location");
          }
        } catch (error) {
          console.error("Reverse geocoding error:", error);
          setLocationError(t("errors.addressManualFallback"));
        } finally {
          setIsGettingLocation(false);
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        let errorMessage = t("errors.locationFailed");
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage += t("errors.locationPermissionDenied");
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage += t("errors.locationUnavailable");
            break;
          case error.TIMEOUT:
            errorMessage += t("errors.locationTimeout");
            break;
          default:
            errorMessage += t("errors.locationUnknown");
            break;
        }
        setLocationError(errorMessage);
        setIsGettingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  };

  const formatOneMapAddress = (result: any): string => {
    const parts: string[] = [];

    if (result.BUILDING && result.BUILDING.toUpperCase() !== "NIL") {
      parts.push(result.BUILDING);
    } else if (result.BLK_NO && result.BLK_NO.toUpperCase() !== "NIL") {
      parts.push(`Blk ${result.BLK_NO}`);
    }

    if (result.ROAD_NAME && result.ROAD_NAME.toUpperCase() !== "NIL") {
      parts.push(result.ROAD_NAME);
    }

    const formatted = parts
      .filter((part) => part && part.toUpperCase() !== "NIL")
      .join(", ");
    return (
      formatted ||
      (result.ADDRESS && result.ADDRESS.toUpperCase() !== "NIL"
        ? result.ADDRESS.replace(/NIL,?\s*/gi, "")
            .replace(/,\s*Singapore\s+\d{6}$/i, "")
            .trim()
        : "")
    );
  };

  const searchAddressByPostalCode = async (code: string) => {
    if (!code || code.trim().length < 4) {
      return; // Don't search if postal code is too short
    }

    setIsSearchingPostalCode(true);
    setPostalCodeError("");
    setResolvedPostalCode("");

    try {
      const oneMapResponse = await fetch(
        `https://www.onemap.gov.sg/api/common/elastic/search?searchVal=${encodeURIComponent(code)}&returnGeom=Y&getAddrDetails=Y&pageNum=1`,
      );

      if (oneMapResponse.ok) {
        const oneMapData = await oneMapResponse.json();

        if (oneMapData.results && oneMapData.results.length > 0) {
          const exactMatch = oneMapData.results.find(
            (r: any) => r.POSTAL === code,
          );
          const result = exactMatch || oneMapData.results[0];

          let formattedAddress = formatOneMapAddress(result);

          formattedAddress = formattedAddress
            .replace(/NIL,?\s*/gi, "")
            .replace(/,\s*,/g, ",")
            .trim();

          if (formattedAddress) {
            formattedAddress = formattedAddress
              .replace(/,\s*Singapore\s+\d{6}$/i, "")
              .replace(/Singapore\s+\d{6}$/i, "")
              .trim();

            if (code && code.length === 6) {
              formattedAddress = `${formattedAddress}, Singapore ${code}`;
            }

            setFormData((prev) => ({
              ...prev,
              address: formattedAddress,
            }));
            setAddressSource("postal");
            setLocationError("");
            setResolvedPostalCode(code);
            setIsSearchingPostalCode(false);
            return;
          }
        }
      }

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&postalcode=${encodeURIComponent(code)}&countrycodes=SG&addressdetails=1&limit=1`,
        {
          headers: {
            "User-Agent": "SandyPOS/1.0", // Required by Nominatim
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to search address");
      }

      const data = await response.json();

      if (data && data.length > 0 && data[0].display_name) {
        const addr = data[0].address || {};
        let formattedAddr = "";

        if (addr.house_number && addr.house_number.toUpperCase() !== "NIL")
          formattedAddr += `${addr.house_number} `;
        if (addr.road && addr.road.toUpperCase() !== "NIL")
          formattedAddr += `${addr.road}, `;
        if (addr.suburb || addr.neighbourhood) {
          const suburb = addr.suburb || addr.neighbourhood;
          if (suburb.toUpperCase() !== "NIL") formattedAddr += `${suburb}, `;
        }
        if (addr.city || addr.state) {
          const city = addr.city || addr.state;
          if (city.toUpperCase() !== "NIL") formattedAddr += `${city} `;
        }
        if (addr.postcode) formattedAddr += `${addr.postcode}`;

        formattedAddr =
          formattedAddr
            .trim()
            .replace(/,$/, "")
            .replace(/NIL,?\s*/gi, "")
            .replace(/,\s*,/g, ",")
            .trim() || data[0].display_name.replace(/NIL,?\s*/gi, "");

        if (formattedAddr) {
          formattedAddr = formattedAddr
            .replace(/,\s*Singapore\s+\d{6}$/i, "")
            .replace(/Singapore\s+\d{6}$/i, "")
            .trim();

          if (code && code.length === 6) {
            formattedAddr = `${formattedAddr}, Singapore ${code}`;
          }
        }

        setFormData((prev) => ({
          ...prev,
          address: formattedAddr,
        }));
        setAddressSource("postal");
        setLocationError("");
        setResolvedPostalCode(code);
      } else {
        setPostalCodeError(t("errors.postalNotFound", { code }));
      }
    } catch (error) {
      console.error("Postal code search error:", error);
      setPostalCodeError(t("errors.postalLookupFailed"));
    } finally {
      setIsSearchingPostalCode(false);
    }
  };

  const handlePostalCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ""); // Only allow numbers
    setError("");
    setPostalCode(value);

    if (value !== resolvedPostalCode) {
      setResolvedPostalCode("");
      setPostalCodeError("");

      if (addressSource === "postal") {
        setFormData((prev) => ({
          ...prev,
          address: "",
        }));
        setAddressSource("manual");
      }
    }

    if (value.length === 6) {
      searchAddressByPostalCode(value);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    if (!formData.name || !formData.name.trim()) {
      setError(t("errors.fullNameRequired"));
      setIsLoading(false);
      return;
    }

    if (!formData.phone || !formData.phone.trim()) {
      setError(t("errors.mobileRequired"));
      setIsLoading(false);
      return;
    }

    if (!formData.address || !formData.address.trim()) {
      setError(t("errors.addressRequired"));
      setIsLoading(false);
      return;
    }

    if (!formData.email || !formData.email.trim()) {
      setError(t("errors.emailRequired"));
      setIsLoading(false);
      return;
    }

    if (!formData.password || !formData.password.trim()) {
      setError(t("errors.passwordRequired"));
      setIsLoading(false);
      return;
    }

    if (formData.password.length < 8) {
      setError(t("errors.passwordMinLength"));
      setIsLoading(false);
      return;
    }

    if (postalCode && postalCode.length > 0 && postalCode.length !== 6) {
      setError(t("errors.postalCodeSixDigits"));
      setIsLoading(false);
      return;
    }

    if (isSearchingPostalCode) {
      setError(t("errors.waitPostalValidation"));
      setIsLoading(false);
      return;
    }

    if (postalCode && resolvedPostalCode !== postalCode) {
      setError(postalCodeError || t("errors.validPostalRequired"));
      setIsLoading(false);
      return;
    }

    try {
      const { data: existingCustomer, error: customerCheckError } =
        await supabase
          .from("customers")
          .select("email")
          .eq("email", formData.email)
          .maybeSingle();

      if (customerCheckError && customerCheckError.code !== "PGRST116") {
        throw customerCheckError;
      }

      if (existingCustomer) {
        throw new Error(t("errors.emailExists"));
      }

      const { data: authData, error: signUpError } = await supabase.auth.signUp(
        {
          email: formData.email,
          password: formData.password,
        },
      );

      if (signUpError) {
        if (signUpError.message.includes("already registered")) {
          throw new Error(t("errors.emailExists"));
        }
        throw signUpError;
      }

      if (!authData.user) {
        throw new Error(t("errors.createFailed"));
      }

      const userData = {
        id: authData.user.id,
        email: formData.email,
        role: USER_ROLES.USER,
        created_at: new Date().toISOString(),
      };

      const { error: userError } = await supabase
        .from("users")
        .insert([userData]);

      if (userError) throw userError;

      let finalAddress = formData.address;
      if (unitNumber && unitNumber.trim()) {
        if (finalAddress && !finalAddress.includes(unitNumber.trim())) {
          if (finalAddress.includes("Singapore")) {
            finalAddress = finalAddress.replace(
              "Singapore",
              `#${unitNumber.trim()}, Singapore`,
            );
          } else {
            if (postalCode && postalCode.length === 6) {
              finalAddress = `${finalAddress}, #${unitNumber.trim()}, Singapore ${postalCode}`;
            } else {
              finalAddress = `${finalAddress}, #${unitNumber.trim()}`;
            }
          }
        }
      } else {
        if (
          postalCode &&
          postalCode.length === 6 &&
          !finalAddress.includes("Singapore")
        ) {
          finalAddress = `${finalAddress}, Singapore ${postalCode}`;
        }
      }

      const customerData = {
        name: formData.name,
        email: formData.email,
        user_id: authData.user.id,
        status: false,
        created_at: new Date().toISOString(),
        address: finalAddress,
        phone: formData.phone,
        customer_code: formData.customer_code || null,
        whatsapp_notifications: formData.whatsapp_notifications,
        company_name: formData.company_name || null,
      };

      const { error: customerError } = await supabase
        .from("customers")
        .insert([customerData]);

      if (customerError) throw customerError;

      alert(t("signupSuccess"));
      router.push("/login");
    } catch (error) {
      console.error("Error:", error);
      setError(error instanceof Error ? error.message : t("errors.generic"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[100svh] bg-gray-100 flex items-start justify-center overflow-y-auto px-4 py-6 sm:px-6 sm:py-12 lg:px-8">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 relative">
        <button
          className="absolute top-4 left-4 text-gray-500 hover:text-gray-700 transition-colors"
          onClick={() => router.push("/")}
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              d="M15 19l-7-7 7-7"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
            />
          </svg>
        </button>

        <div className="p-8">
          <h1 className="text-2xl font-bold text-center mb-8">
            {t("registerAccount")}
          </h1>

          <form className="space-y-6" onSubmit={handleSignUp}>
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-center">
                {error}
              </div>
            )}

            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-2"
                htmlFor="name"
              >
                {t("fullName")}
              </label>
              <input
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                id="name"
                placeholder={t("fullNamePlaceholder")}
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-2"
                htmlFor="company_name"
              >
                {t("companyNameOptional")}
              </label>
              <input
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                id="company_name"
                placeholder={t("companyNamePlaceholder")}
                type="text"
                value={formData.company_name}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    company_name: e.target.value,
                  }))
                }
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-2"
                htmlFor="phone"
              >
                {t("mobileNumber")}
              </label>
              <input
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                id="phone"
                placeholder={t("mobilePlaceholder")}
                type="tel"
                value={formData.phone}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, phone: e.target.value }))
                }
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-2"
                htmlFor="postal_code"
              >
                {t("postalCode")}
              </label>
              <input
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                id="postal_code"
                maxLength={6}
                placeholder={t("postalCodePlaceholder")}
                type="text"
                value={postalCode}
                onChange={handlePostalCodeChange}
              />
              {isSearchingPostalCode && (
                <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                  <svg
                    className="animate-spin h-3 w-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      fill="currentColor"
                    ></path>
                  </svg>
                  {t("searchingAddress")}
                </p>
              )}
              {postalCode &&
                postalCode.length > 0 &&
                postalCode.length !== 6 && (
                  <p className="text-xs text-red-600 mt-1">
                    {t("postalCodeSixDigits")}
                  </p>
                )}
              {postalCodeError && (
                <p className="text-xs text-red-600 mt-1">{postalCodeError}</p>
              )}
              {postalCode &&
                postalCode.length === 6 &&
                !isSearchingPostalCode &&
                !postalCodeError && (
                  <p className="text-xs text-gray-500 mt-1">
                    {resolvedPostalCode === postalCode
                      ? t("addressAutoFilled")
                      : t("addressWillAutoFill")}
                  </p>
                )}
            </div>

            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-2"
                htmlFor="unit_number"
              >
                {t("unitNumberOptional")}
              </label>
              <input
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                id="unit_number"
                placeholder={t("unitNumberPlaceholder")}
                type="text"
                value={unitNumber}
                onChange={(e) => setUnitNumber(e.target.value)}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  className="block text-sm font-medium text-gray-700"
                  htmlFor="address"
                >
                  {t("address")}
                </label>
                <button
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:bg-green-400 disabled:cursor-not-allowed"
                  disabled={isGettingLocation}
                  title={t("getLocationTitle")}
                  type="button"
                  onClick={getCurrentLocation}
                >
                  {isGettingLocation ? (
                    <>
                      <svg
                        className="animate-spin h-3 w-3 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          fill="currentColor"
                        ></path>
                      </svg>
                      <span>{t("gettingLocation")}</span>
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                        />
                        <path
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                        />
                      </svg>
                      <span>{t("useMyLocation")}</span>
                    </>
                  )}
                </button>
              </div>
              <div className="space-y-2">
                <textarea
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  id="address"
                  placeholder={t("addressPlaceholderWithLocation")}
                  rows={3}
                  value={(() => {
                    let displayAddress = formData.address;
                    if (unitNumber && unitNumber.trim() && displayAddress) {
                      if (!displayAddress.includes(unitNumber.trim())) {
                        if (displayAddress.includes("Singapore")) {
                          displayAddress = displayAddress.replace(
                            "Singapore",
                            `#${unitNumber.trim()}, Singapore`,
                          );
                        } else {
                          displayAddress = `${displayAddress}, #${unitNumber.trim()}`;
                        }
                      }
                    }
                    return displayAddress;
                  })()}
                  onChange={(e) => {
                    let baseAddress = e.target.value;
                    if (unitNumber && unitNumber.trim()) {
                      baseAddress = baseAddress
                        .replace(`#${unitNumber.trim()}, `, "")
                        .replace(`, #${unitNumber.trim()}`, "")
                        .trim();
                    }
                    setLocationError("");
                    setAddressSource("manual");
                    setFormData((prev) => ({ ...prev, address: baseAddress }));
                  }}
                />
                {locationError && (
                  <p className="text-xs text-red-600">{locationError}</p>
                )}
              </div>
            </div>

            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-2"
                htmlFor="email"
              >
                {t("emailAddress")}
              </label>
              <input
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                id="email"
                placeholder={t("emailPlaceholder")}
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
              />
            </div>

            <div>
              <label
                className="block text-sm font-medium text-gray-700 mb-2"
                htmlFor="password"
              >
                {t("password")}
              </label>
              <input
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                id="password"
                minLength={8}
                placeholder={t("passwordPlaceholderMin")}
                type="password"
                value={formData.password}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, password: e.target.value }))
                }
              />
              {formData.password && (
                <div className="mt-2">
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${
                        passwordStrength.strength === "weak"
                          ? "bg-red-500"
                          : passwordStrength.strength === "medium"
                            ? "bg-yellow-500"
                            : "bg-green-500"
                      }`}
                      style={{
                        width: `${(passwordStrength.score / 6) * 100}%`,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-medium ${
                        passwordStrength.strength === "weak"
                          ? "text-red-600"
                          : passwordStrength.strength === "medium"
                            ? "text-yellow-600"
                            : "text-green-600"
                      }`}
                    >
                      {t("passwordStrength", {
                        strength:
                          passwordStrength.strength === "weak"
                            ? t("strengthWeak")
                            : passwordStrength.strength === "medium"
                              ? t("strengthMedium")
                              : t("strengthStrong"),
                      })}
                    </span>
                  </div>

                  {passwordStrength.feedback && (
                    <p className="text-xs text-gray-500 mt-1">
                      {passwordStrength.feedback}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center">
              <input
                checked={formData.whatsapp_notifications}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                id="whatsapp_notifications"
                type="checkbox"
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    whatsapp_notifications: e.target.checked,
                  }))
                }
              />
              <label
                className="ml-2 block text-sm text-gray-700"
                htmlFor="whatsapp_notifications"
              >
                {t("whatsappOptIn")}
              </label>
            </div>

            <button
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors disabled:bg-blue-400"
              disabled={isLoading}
              type="submit"
            >
              {isLoading ? t("processing") : t("signUp")}
            </button>

            <div className="text-center text-sm text-gray-600">
              <button
                className="text-blue-600 hover:underline"
                type="button"
                onClick={() => router.push("/login")}
              >
                {t("alreadyHaveAccount")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
