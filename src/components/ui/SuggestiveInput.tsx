import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { Input } from "./input";
import { roomsApi } from "../../lib/api/rooms";
import { cn } from "../../lib/utils";

import {
  SearchableCountryPicker,
  parsePhoneAndCountry,
  combinePhoneAndCountry,
} from "./phone-input-with-country";

interface SuggestiveInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  field: "customerName" | "customerPhone" | "customerEmail" | "companyName" | "companyGST" | "companyNumber";
  value: string;
  onChange: (value: string) => void;
}

export function SuggestiveInput({
  field,
  value,
  onChange,
  className,
  ...props
}: SuggestiveInputProps) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastFetchedQuery = useRef<string>("");

  const isPhoneField = field === "customerPhone" || field === "companyNumber";

  const { countryCode, number } = React.useMemo(
    () => (isPhoneField ? parsePhoneAndCountry(value) : { countryCode: "+91", number: value }),
    [value, isPhoneField]
  );

  // Debounced suggestion fetcher
  useEffect(() => {
    if (!isOpen || !value || value.trim() === "") {
      setSuggestions([]);
      return;
    }

    // Don't refetch if query hasn't changed (e.g., when index changes or focus re-enters)
    if (value === lastFetchedQuery.current) return;

    const timer = setTimeout(async () => {
      try {
        lastFetchedQuery.current = value;
        const queryVal = isPhoneField ? number : value;
        if (!queryVal) {
          setSuggestions([]);
          return;
        }
        const res = await roomsApi.getBookingSuggestions(field, queryVal);
        if (Array.isArray(res)) {
          setSuggestions(res);
        }
      } catch (err) {
        console.error("Failed to fetch suggestions", err);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [value, isOpen, field, isPhoneField, number]);

  // Click outside listener to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && activeIndex < suggestions.length) {
        e.preventDefault();
        selectSuggestion(suggestions[activeIndex]);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const selectSuggestion = (val: string) => {
    if (isPhoneField) {
      const combined = combinePhoneAndCountry(countryCode, val);
      onChange(combined);
      lastFetchedQuery.current = combined;
    } else {
      onChange(val);
      lastFetchedQuery.current = val;
    }
    setSuggestions([]);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  if (isPhoneField) {
    return (
      <div className="flex gap-1.5 items-center w-full">
        <SearchableCountryPicker
          value={countryCode}
          onChange={(newCode) => {
            const combined = combinePhoneAndCountry(newCode, number);
            onChange(combined);
          }}
          disabled={props.disabled}
        />
        <div ref={containerRef} className="relative flex-1">
          <Input
            value={number}
            type="tel"
            inputMode="numeric"
            onChange={(e) => {
              const cleanVal = e.target.value.replace(/\D/g, "");
              const combined = combinePhoneAndCountry(countryCode, cleanVal);
              onChange(combined);
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => {
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            className={className}
            {...props}
          />
          {isOpen && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-md border border-gray-200 bg-white/95 backdrop-blur-sm p-1 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none dark:border-gray-800 dark:bg-gray-950/95">
              {suggestions.map((suggestion, index) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => selectSuggestion(suggestion)}
                  className={cn(
                    "w-full text-left rounded-sm px-3 py-2 text-sm text-gray-700 dark:text-gray-200 transition-colors",
                    activeIndex === index
                      ? "bg-indigo-50 text-indigo-950 dark:bg-indigo-950/50 dark:text-indigo-50 font-medium"
                      : "hover:bg-gray-50 dark:hover:bg-gray-900"
                  )}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <Input
        value={value}
        type={props.type || "text"}
        inputMode={props.inputMode}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => {
          setIsOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        className={className}
        {...props}
      />
      {isOpen && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-md border border-gray-200 bg-white/95 backdrop-blur-sm p-1 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none dark:border-gray-800 dark:bg-gray-950/95">
          {suggestions.map((suggestion, index) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => selectSuggestion(suggestion)}
              className={cn(
                "w-full text-left rounded-sm px-3 py-2 text-sm text-gray-700 dark:text-gray-200 transition-colors",
                activeIndex === index
                  ? "bg-indigo-50 text-indigo-950 dark:bg-indigo-950/50 dark:text-indigo-50 font-medium"
                  : "hover:bg-gray-50 dark:hover:bg-gray-900"
              )}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
