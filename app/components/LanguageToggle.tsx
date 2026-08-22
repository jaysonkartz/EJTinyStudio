import React from "react";
import { Languages } from "lucide-react";

interface LanguageToggleProps {
  isEnglish: boolean;
  onToggle: () => void;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({ isEnglish, onToggle }) => {
  return (
    <button
      aria-label={isEnglish ? "Switch to Chinese" : "Switch to English"}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gray-200 text-gray-700 transition-colors hover:bg-gray-300"
      title={isEnglish ? "中文" : "English"}
      type="button"
      onClick={onToggle}
    >
      <Languages className="h-4 w-4" aria-hidden />
    </button>
  );
};
