import React, { useEffect, useState } from "react";
import { Search } from "lucide-react";

interface SearchBarProps {
  searchTerm: string;
  isEnglish: boolean;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  searchTerm,
  isEnglish,
  onSearchChange,
  onClearSearch,
}) => {
  const [inputValue, setInputValue] = useState(searchTerm);

  useEffect(() => {
    setInputValue(searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      onSearchChange(inputValue);
    }, 300);

    return () => clearTimeout(timeout);
  }, [inputValue, onSearchChange]);

  return (
    <div className="relative w-full">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
      <input
        aria-label={isEnglish ? "Search products" : "搜索产品"}
        className="w-full rounded-full border border-gray-200 bg-white py-2 pl-10 pr-4 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 md:w-72"
        placeholder={isEnglish ? "Search products..." : "搜索产品..."}
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setInputValue("");
            e.currentTarget.blur();
            onClearSearch();
          }
        }}
      />
    </div>
  );
};
