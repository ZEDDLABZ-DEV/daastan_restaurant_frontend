import * as React from "react";
import { format, parse } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Calendar } from "./calendar";

export interface DatePickerDDMMYYYYProps {
  value?: string; // Expects "YYYY-MM-DD" or ISO string
  onChange: (dateStr: string) => void; // Returns "YYYY-MM-DD"
  min?: string; // Optional "YYYY-MM-DD" minimum date
  className?: string;
  disabled?: boolean;
  placeholder?: string;
}

export function DatePickerDDMMYYYY({
  value,
  onChange,
  min,
  className = "",
  disabled = false,
  placeholder = "dd/mm/yyyy",
}: DatePickerDDMMYYYYProps) {
  const [open, setOpen] = React.useState(false);

  // Parse YYYY-MM-DD or ISO string to Date
  const selectedDate = React.useMemo(() => {
    if (!value) return undefined;
    const cleanDateStr = value.split("T")[0];
    if (!cleanDateStr) return undefined;
    const parsed = parse(cleanDateStr, "yyyy-MM-dd", new Date());
    return isNaN(parsed.getTime()) ? undefined : parsed;
  }, [value]);

  const minDate = React.useMemo(() => {
    if (!min) return undefined;
    const cleanMinStr = min.split("T")[0];
    if (!cleanMinStr) return undefined;
    const parsed = parse(cleanMinStr, "yyyy-MM-dd", new Date());
    return isNaN(parsed.getTime()) ? undefined : parsed;
  }, [min]);

  // Display string formatted as dd/MM/yyyy
  const displayFormattedDate = selectedDate
    ? format(selectedDate, "dd/MM/yyyy")
    : "";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={`flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background font-semibold text-indigo-900 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
        >
          <span>{displayFormattedDate || placeholder}</span>
          <CalendarIcon className="h-4 w-4 opacity-60 ml-2" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 bg-white shadow-xl rounded-xl border border-gray-200" align="start">
        <Calendar
          mode="single"
          selected={selectedDate}
          disabled={
            minDate
              ? (date) => {
                  const d = new Date(date);
                  d.setHours(0, 0, 0, 0);
                  const m = new Date(minDate);
                  m.setHours(0, 0, 0, 0);
                  return d < m;
                }
              : undefined
          }
          onSelect={(date) => {
            if (date) {
              const yyyy = date.getFullYear();
              const mm = String(date.getMonth() + 1).padStart(2, "0");
              const dd = String(date.getDate()).padStart(2, "0");
              onChange(`${yyyy}-${mm}-${dd}`);
            }
            setOpen(false);
          }}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}
