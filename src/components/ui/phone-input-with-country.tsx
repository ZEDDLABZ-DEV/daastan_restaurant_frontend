import * as React from "react";
import { useState, useMemo, useRef, useEffect } from "react";
import { Search, ChevronDown, Plus, Check } from "lucide-react";
import { Input } from "./input";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export interface CountryCodeItem {
  code: string;
  flag: string;
  country: string;
  iso: string;
}

export const ALL_COUNTRY_CODES: CountryCodeItem[] = [
  { code: "+91", flag: "🇮🇳", country: "India", iso: "IN" },
  { code: "+1", flag: "🇺🇸", country: "United States", iso: "US" },
  { code: "+44", flag: "🇬🇧", country: "United Kingdom", iso: "GB" },
  { code: "+971", flag: "🇦🇪", country: "United Arab Emirates", iso: "AE" },
  { code: "+966", flag: "🇸🇦", country: "Saudi Arabia", iso: "SA" },
  { code: "+1", flag: "🇨🇦", country: "Canada", iso: "CA" },
  { code: "+61", flag: "🇦🇺", country: "Australia", iso: "AU" },
  { code: "+49", flag: "🇩🇪", country: "Germany", iso: "DE" },
  { code: "+33", flag: "🇫🇷", country: "France", iso: "FR" },
  { code: "+65", flag: "🇸🇬", country: "Singapore", iso: "SG" },
  { code: "+81", flag: "🇯🇵", country: "Japan", iso: "JP" },
  { code: "+86", flag: "🇨🇳", country: "China", iso: "CN" },
  { code: "+977", flag: "🇳🇵", country: "Nepal", iso: "NP" },
  { code: "+94", flag: "🇱🇰", country: "Sri Lanka", iso: "LK" },
  { code: "+880", flag: "🇧🇩", country: "Bangladesh", iso: "BD" },
  { code: "+92", flag: "🇵🇰", country: "Pakistan", iso: "PK" },
  { code: "+968", flag: "🇴🇲", country: "Oman", iso: "OM" },
  { code: "+974", flag: "🇶🇦", country: "Qatar", iso: "QA" },
  { code: "+965", flag: "🇰🇼", country: "Kuwait", iso: "KW" },
  { code: "+973", flag: "🇧🇭", country: "Bahrain", iso: "BH" },
  { code: "+60", flag: "🇲🇾", country: "Malaysia", iso: "MY" },
  { code: "+62", flag: "🇮🇩", country: "Indonesia", iso: "ID" },
  { code: "+63", flag: "🇵🇭", country: "Philippines", iso: "PH" },
  { code: "+66", flag: "🇹🇭", country: "Thailand", iso: "TH" },
  { code: "+84", flag: "🇻🇳", country: "Vietnam", iso: "VN" },
  { code: "+82", flag: "🇰🇷", country: "South Korea", iso: "KR" },
  { code: "+7", flag: "🇷🇺", country: "Russia", iso: "RU" },
  { code: "+39", flag: "🇮🇹", country: "Italy", iso: "IT" },
  { code: "+34", flag: "🇪🇸", country: "Spain", iso: "ES" },
  { code: "+351", flag: "🇵🇹", country: "Portugal", iso: "PT" },
  { code: "+31", flag: "🇳🇱", country: "Netherlands", iso: "NL" },
  { code: "+32", flag: "🇧🇪", country: "Belgium", iso: "BE" },
  { code: "+41", flag: "🇨🇭", country: "Switzerland", iso: "CH" },
  { code: "+43", flag: "🇦🇹", country: "Austria", iso: "AT" },
  { code: "+46", flag: "🇸🇪", country: "Sweden", iso: "SE" },
  { code: "+47", flag: "🇳🇴", country: "Norway", iso: "NO" },
  { code: "+45", flag: "🇩🇰", country: "Denmark", iso: "DK" },
  { code: "+358", flag: "🇫🇮", country: "Finland", iso: "FI" },
  { code: "+353", flag: "🇮🇪", country: "Ireland", iso: "IE" },
  { code: "+48", flag: "🇵🇱", country: "Poland", iso: "PL" },
  { code: "+90", flag: "🇹🇷", country: "Turkey", iso: "TR" },
  { code: "+30", flag: "🇬🇷", country: "Greece", iso: "GR" },
  { code: "+20", flag: "🇪🇬", country: "Egypt", iso: "EG" },
  { code: "+27", flag: "🇿🇦", country: "South Africa", iso: "ZA" },
  { code: "+234", flag: "🇳🇬", country: "Nigeria", iso: "NG" },
  { code: "+254", flag: "🇰🇪", country: "Kenya", iso: "KE" },
  { code: "+55", flag: "🇧🇷", country: "Brazil", iso: "BR" },
  { code: "+52", flag: "🇲🇽", country: "Mexico", iso: "MX" },
  { code: "+54", flag: "🇦🇷", country: "Argentina", iso: "AR" },
  { code: "+56", flag: "🇨🇱", country: "Chile", iso: "CL" },
  { code: "+57", flag: "🇨🇴", country: "Colombia", iso: "CO" },
  { code: "+51", flag: "🇵🇪", country: "Peru", iso: "PE" },
  { code: "+64", flag: "🇳🇿", country: "New Zealand", iso: "NZ" },
  { code: "+852", flag: "🇭🇰", country: "Hong Kong", iso: "HK" },
  { code: "+886", flag: "🇹🇼", country: "Taiwan", iso: "TW" },
  { code: "+972", flag: "🇮🇱", country: "Israel", iso: "IL" },
  { code: "+962", flag: "🇯🇴", country: "Jordan", iso: "JO" },
  { code: "+961", flag: "🇱🇧", country: "Lebanon", iso: "LB" },
  { code: "+964", flag: "🇮🇶", country: "Iraq", iso: "IQ" },
  { code: "+98", flag: "🇮🇷", country: "Iran", iso: "IR" },
  { code: "+93", flag: "🇦🇫", country: "Afghanistan", iso: "AF" },
  { code: "+355", flag: "🇦🇱", country: "Albania", iso: "AL" },
  { code: "+213", flag: "🇩🇿", country: "Algeria", iso: "DZ" },
  { code: "+376", flag: "🇦🇩", country: "Andorra", iso: "AD" },
  { code: "+244", flag: "🇦🇴", country: "Angola", iso: "AO" },
  { code: "+374", flag: "🇦🇲", country: "Armenia", iso: "AM" },
  { code: "+994", flag: "🇦🇿", country: "Azerbaijan", iso: "AZ" },
  { code: "+973", flag: "🇧🇭", country: "Bahrain", iso: "BH" },
  { code: "+375", flag: "🇧🇾", country: "Belarus", iso: "BY" },
  { code: "+501", flag: "🇧🇿", country: "Belize", iso: "BZ" },
  { code: "+229", flag: "🇧🇯", country: "Benin", iso: "BJ" },
  { code: "+975", flag: "🇧🇹", country: "Bhutan", iso: "BT" },
  { code: "+591", flag: "🇧🇴", country: "Bolivia", iso: "BO" },
  { code: "+387", flag: "🇧🇦", country: "Bosnia and Herzegovina", iso: "BA" },
  { code: "+267", flag: "🇧🇼", country: "Botswana", iso: "BW" },
  { code: "+673", flag: "🇧🇳", country: "Brunei", iso: "BN" },
  { code: "+359", flag: "🇧🇬", country: "Bulgaria", iso: "BG" },
  { code: "+226", flag: "🇧🇫", country: "Burkina Faso", iso: "BF" },
  { code: "+257", flag: "🇧🇮", country: "Burundi", iso: "BI" },
  { code: "+855", flag: "🇰🇭", country: "Cambodia", iso: "KH" },
  { code: "+237", flag: "🇨🇲", country: "Cameroon", iso: "CM" },
  { code: "+238", flag: "🇨🇻", country: "Cape Verde", iso: "CV" },
  { code: "+236", flag: "🇨🇫", country: "Central African Republic", iso: "CF" },
  { code: "+235", flag: "🇹🇩", country: "Chad", iso: "TD" },
  { code: "+242", flag: "🇨🇬", country: "Congo", iso: "CG" },
  { code: "+506", flag: "🇨🇷", country: "Costa Rica", iso: "CR" },
  { code: "+385", flag: "🇭🇷", country: "Croatia", iso: "HR" },
  { code: "+53", flag: "🇨🇺", country: "Cuba", iso: "CU" },
  { code: "+357", flag: "🇨🇾", country: "Cyprus", iso: "CY" },
  { code: "+420", flag: "🇨🇿", country: "Czech Republic", iso: "CZ" },
  { code: "+253", flag: "🇩🇯", country: "Djibouti", iso: "DJ" },
  { code: "+593", flag: "🇪🇨", country: "Ecuador", iso: "EC" },
  { code: "+503", flag: "🇸🇻", country: "El Salvador", iso: "SV" },
  { code: "+240", flag: "🇬🇶", country: "Equatorial Guinea", iso: "GQ" },
  { code: "+291", flag: "🇪🇷", country: "Eritrea", iso: "ER" },
  { code: "+372", flag: "🇪🇪", country: "Estonia", iso: "EE" },
  { code: "+251", flag: "🇪🇹", country: "Ethiopia", iso: "ET" },
  { code: "+679", flag: "🇫🇯", country: "Fiji", iso: "FJ" },
  { code: "+241", flag: "🇬🇦", country: "Gabon", iso: "GA" },
  { code: "+220", flag: "🇬🇲", country: "Gambia", iso: "GM" },
  { code: "+995", flag: "🇬🇪", country: "Georgia", iso: "GE" },
  { code: "+233", flag: "🇬🇭", country: "Ghana", iso: "GH" },
  { code: "+502", flag: "🇬🇹", country: "Guatemala", iso: "GT" },
  { code: "+224", flag: "🇬🇳", country: "Guinea", iso: "GN" },
  { code: "+504", flag: "🇭🇳", country: "Honduras", iso: "HN" },
  { code: "+36", flag: "🇭🇺", country: "Hungary", iso: "HU" },
  { code: "+354", flag: "🇮🇸", country: "Iceland", iso: "IS" },
  { code: "+225", flag: "🇨🇮", country: "Ivory Coast", iso: "CI" },
  { code: "+855", flag: "🇰🇭", country: "Cambodia", iso: "KH" },
  { code: "+254", flag: "🇰🇪", country: "Kenya", iso: "KE" },
  { code: "+996", flag: "🇰🇬", country: "Kyrgyzstan", iso: "KG" },
  { code: "+856", flag: "🇱🇦", country: "Laos", iso: "LA" },
  { code: "+371", flag: "🇱🇻", country: "Latvia", iso: "LV" },
  { code: "+231", flag: "🇱🇷", country: "Liberia", iso: "LR" },
  { code: "+218", flag: "🇱🇾", country: "Libya", iso: "LY" },
  { code: "+370", flag: "🇱🇹", country: "Lithuania", iso: "LT" },
  { code: "+352", flag: "🇱🇺", country: "Luxembourg", iso: "LU" },
  { code: "+853", flag: "🇲🇴", country: "Macau", iso: "MO" },
  { code: "+389", flag: "🇲🇰", country: "North Macedonia", iso: "MK" },
  { code: "+261", flag: "🇲🇬", country: "Madagascar", iso: "MG" },
  { code: "+265", flag: "🇲🇼", country: "Malawi", iso: "MW" },
  { code: "+960", flag: "🇲🇻", country: "Maldives", iso: "MV" },
  { code: "+223", flag: "🇲🇱", country: "Mali", iso: "ML" },
  { code: "+356", flag: "🇲🇹", country: "Malta", iso: "MT" },
  { code: "+222", flag: "🇲🇷", country: "Mauritania", iso: "MR" },
  { code: "+230", flag: "🇲🇺", country: "Mauritius", iso: "MU" },
  { code: "+373", flag: "🇲🇩", country: "Moldova", iso: "MD" },
  { code: "+377", flag: "🇲🇨", country: "Monaco", iso: "MC" },
  { code: "+976", flag: "🇲🇳", country: "Mongolia", iso: "MN" },
  { code: "+382", flag: "🇲🇪", country: "Montenegro", iso: "ME" },
  { code: "+212", flag: "🇲🇦", country: "Morocco", iso: "MA" },
  { code: "+258", flag: "🇲🇿", country: "Mozambique", iso: "MZ" },
  { code: "+95", flag: "🇲🇲", country: "Myanmar", iso: "MM" },
  { code: "+264", flag: "🇳🇦", country: "Namibia", iso: "NA" },
  { code: "+505", flag: "🇳🇮", country: "Nicaragua", iso: "NI" },
  { code: "+227", flag: "🇳🇪", country: "Niger", iso: "NE" },
  { code: "+850", flag: "🇰🇵", country: "North Korea", iso: "KP" },
  { code: "+507", flag: "🇵🇦", country: "Panama", iso: "PA" },
  { code: "+595", flag: "🇵🇾", country: "Paraguay", iso: "PY" },
  { code: "+509", flag: "🇭🇹", country: "Haiti", iso: "HT" },
  { code: "+40", flag: "🇷🇴", country: "Romania", iso: "RO" },
  { code: "+250", flag: "🇷🇼", country: "Rwanda", iso: "RW" },
  { code: "+221", flag: "🇸🇳", country: "Senegal", iso: "SN" },
  { code: "+381", flag: "🇷🇸", country: "Serbia", iso: "RS" },
  { code: "+232", flag: "🇸🇱", country: "Sierra Leone", iso: "SL" },
  { code: "+421", flag: "🇸🇰", country: "Slovakia", iso: "SK" },
  { code: "+386", flag: "🇸🇮", country: "Slovenia", iso: "SI" },
  { code: "+252", flag: "🇸🇴", country: "Somalia", iso: "SO" },
  { code: "+249", flag: "🇸🇩", country: "Sudan", iso: "SD" },
  { code: "+597", flag: "🇸🇷", country: "Suriname", iso: "SR" },
  { code: "+963", flag: "🇸🇾", country: "Syria", iso: "SY" },
  { code: "+992", flag: "🇹🇯", country: "Tajikistan", iso: "TJ" },
  { code: "+255", flag: "🇹🇿", country: "Tanzania", iso: "TZ" },
  { code: "+228", flag: "🇹🇬", country: "Togo", iso: "TG" },
  { code: "+216", flag: "🇹🇳", country: "Tunisia", iso: "TN" },
  { code: "+993", flag: "🇹🇲", country: "Turkmenistan", iso: "TM" },
  { code: "+256", flag: "🇺🇬", country: "Uganda", iso: "UG" },
  { code: "+380", flag: "🇺🇦", country: "Ukraine", iso: "UA" },
  { code: "+598", flag: "🇺🇾", country: "Uruguay", iso: "UY" },
  { code: "+998", flag: "🇺🇿", country: "Uzbekistan", iso: "UZ" },
  { code: "+58", flag: "🇻🇪", country: "Venezuela", iso: "VE" },
  { code: "+967", flag: "🇾🇪", country: "Yemen", iso: "YE" },
  { code: "+260", flag: "🇿🇲", country: "Zambia", iso: "ZM" },
  { code: "+263", flag: "🇿🇼", country: "Zimbabwe", iso: "ZW" },
];

export function parsePhoneAndCountry(fullValue: string = "") {
  if (!fullValue) return { countryCode: "+91", number: "" };
  const trimmed = fullValue.trim();
  if (trimmed.startsWith("+")) {
    const sortedCodes = [...ALL_COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);
    const matched = sortedCodes.find((c) => trimmed.startsWith(c.code));
    if (matched) {
      const rest = trimmed.slice(matched.code.length).trim().replace(/\D/g, "");
      return { countryCode: matched.code, number: rest };
    }
    // Handles custom codes like "+1234 987654321"
    const matchCustom = trimmed.match(/^(\+\d+)\s*(.*)$/);
    if (matchCustom) {
      return { countryCode: matchCustom[1], number: matchCustom[2].replace(/\D/g, "") };
    }
  }
  return { countryCode: "+91", number: trimmed.replace(/\D/g, "") };
}

export function combinePhoneAndCountry(code: string, num: string) {
  const cleanCode = code.startsWith("+") ? code.trim() : `+${code.trim().replace(/\D/g, "")}`;
  const cleanNum = num.replace(/\D/g, "");
  if (!cleanNum) return "";
  return `${cleanCode} ${cleanNum}`;
}

export interface SearchableCountryPickerProps {
  value: string; // Dial code e.g. "+91"
  onChange: (code: string) => void;
  disabled?: boolean;
  className?: string;
}

export function SearchableCountryPicker({
  value,
  onChange,
  disabled = false,
  className = "",
}: SearchableCountryPickerProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery("");
    }
  }, [open]);

  // Find currently selected country info
  const selectedItem = useMemo(() => {
    const found = ALL_COUNTRY_CODES.find((c) => c.code === value);
    if (found) return found;
    return { code: value || "+91", flag: "🌐", country: "Custom", iso: "CUSTOM" };
  }, [value]);

  // Filter country codes by search query
  const filteredCountries = useMemo(() => {
    if (!searchQuery.trim()) return ALL_COUNTRY_CODES;
    const q = searchQuery.toLowerCase().trim();
    const cleanDigits = q.replace(/\D/g, "");

    return ALL_COUNTRY_CODES.filter(
      (c) =>
        c.country.toLowerCase().includes(q) ||
        c.code.includes(q) ||
        (cleanDigits && c.code.replace(/\D/g, "").includes(cleanDigits)) ||
        c.iso.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  // Check if typed query could be a custom dial code
  const customDialCodeCandidate = useMemo(() => {
    const clean = searchQuery.trim().replace(/[^\d+]/g, "");
    if (!clean) return null;
    const formattedCode = clean.startsWith("+") ? clean : `+${clean}`;
    if (formattedCode.length >= 2 && !ALL_COUNTRY_CODES.some((c) => c.code === formattedCode)) {
      return formattedCode;
    }
    return null;
  }, [searchQuery]);

  const selectCode = (code: string) => {
    onChange(code);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={`flex h-10 items-center justify-between gap-1.5 rounded-md border border-input bg-background px-2.5 py-1 text-xs font-semibold text-gray-800 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 shrink-0 ${className}`}
        >
          <span className="flex items-center gap-1.5 truncate max-w-[85px]">
            <span className="text-sm">{selectedItem.flag}</span>
            <span>{selectedItem.code}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 opacity-60 shrink-0 ml-0.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-72 p-2 bg-white shadow-xl rounded-xl border border-gray-200 z-[100]"
        align="start"
      >
        <div className="space-y-2">
          {/* Search Header */}
          <div className="relative flex items-center">
            <Search className="absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Type country name or code (+91, UK)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-8 pr-2.5 text-xs rounded-md border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
            />
          </div>

          {/* Custom Dial Code Quick Action if search is unique code */}
          {customDialCodeCandidate && (
            <button
              type="button"
              onClick={() => selectCode(customDialCodeCandidate)}
              className="w-full flex items-center gap-2 p-2 rounded-lg bg-indigo-50 text-indigo-900 border border-indigo-100 hover:bg-indigo-100 text-xs font-semibold text-left transition-colors"
            >
              <Plus className="h-4 w-4 text-indigo-600 shrink-0" />
              <span>Use custom code: <strong className="text-indigo-950 font-bold">{customDialCodeCandidate}</strong></span>
            </button>
          )}

          {/* Country List */}
          <div className="max-h-60 overflow-y-auto space-y-0.5 pr-0.5">
            {filteredCountries.length === 0 && !customDialCodeCandidate ? (
              <div className="py-6 text-center text-xs text-muted-foreground space-y-1">
                <p>No country found matching "{searchQuery}"</p>
                {searchQuery.replace(/\D/g, "") && (
                  <button
                    type="button"
                    onClick={() => selectCode(`+${searchQuery.replace(/\D/g, "")}`)}
                    className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Use "+{searchQuery.replace(/\D/g, "")}" as custom code
                  </button>
                )}
              </div>
            ) : (
              filteredCountries.map((item) => {
                const isSelected = item.code === value;
                return (
                  <button
                    key={`${item.iso}-${item.code}`}
                    type="button"
                    onClick={() => selectCode(item.code)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors text-left ${
                      isSelected
                        ? "bg-indigo-50 text-indigo-950 font-bold"
                        : "hover:bg-gray-100 text-gray-700"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="text-base leading-none">{item.flag}</span>
                      <span className="truncate">{item.country}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0 ml-2 font-semibold text-gray-900">
                      <span>{item.code}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-indigo-600" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export interface PhoneInputWithCountryProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  value: string;
  onChange: (value: string) => void;
  selectClassName?: string;
}

export function PhoneInputWithCountry({
  value,
  onChange,
  className = "",
  selectClassName = "",
  placeholder = "Enter phone number",
  disabled = false,
  ...props
}: PhoneInputWithCountryProps) {
  const { countryCode, number } = useMemo(
    () => parsePhoneAndCountry(value),
    [value]
  );

  const handleCountryChange = (newCode: string) => {
    const combined = combinePhoneAndCountry(newCode, number);
    onChange(combined);
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleanNum = e.target.value.replace(/\D/g, "");
    const combined = combinePhoneAndCountry(countryCode, cleanNum);
    onChange(combined);
  };

  return (
    <div className="flex gap-1.5 items-center w-full">
      <SearchableCountryPicker
        value={countryCode}
        onChange={handleCountryChange}
        disabled={disabled}
        className={selectClassName}
      />
      <Input
        type="tel"
        inputMode="numeric"
        value={number}
        onChange={handleNumberChange}
        placeholder={placeholder}
        disabled={disabled}
        className={className}
        {...props}
      />
    </div>
  );
}
