import * as React from "react";
import { format, parse } from "date-fns";
import { Calendar as CalendarIcon, Clock } from "lucide-react";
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

export interface DateTimePickerDDMMYYYYProps {
  value?: string; // Expects "YYYY-MM-DDTHH:mm" or ISO string
  onChange: (datetimeStr: string) => void; // Returns "YYYY-MM-DDTHH:mm"
  min?: string;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
}

export function DateTimePickerDDMMYYYY({
  value,
  onChange,
  min,
  className = "",
  disabled = false,
  placeholder = "dd/mm/yyyy, hh:mm AM/PM",
}: DateTimePickerDDMMYYYYProps) {
  const [open, setOpen] = React.useState(false);

  const selectedDate = React.useMemo(() => {
    if (!value) return undefined;
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? undefined : parsed;
  }, [value]);

  const minDate = React.useMemo(() => {
    if (!min) return undefined;
    const parsed = new Date(min);
    return isNaN(parsed.getTime()) ? undefined : parsed;
  }, [min]);

  const displayFormattedDateTime = selectedDate
    ? format(selectedDate, "dd/MM/yyyy, hh:mm a")
    : "";

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;
    const currentHours = selectedDate ? selectedDate.getHours() : 12;
    const currentMinutes = selectedDate ? selectedDate.getMinutes() : 0;
    date.setHours(currentHours, currentMinutes, 0, 0);

    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    const hh = String(date.getHours()).padStart(2, "0");
    const minStr = String(date.getMinutes()).padStart(2, "0");

    onChange(`${yyyy}-${mm}-${dd}T${hh}:${minStr}`);
  };

  const handleTimeChange = (timeStr: string) => {
    if (!timeStr) return;
    const baseDate = selectedDate || new Date();
    const [h, m] = timeStr.split(":").map(Number);
    const yyyy = baseDate.getFullYear();
    const mm = String(baseDate.getMonth() + 1).padStart(2, "0");
    const dd = String(baseDate.getDate()).padStart(2, "0");
    const hh = String(h).padStart(2, "0");
    const minStr = String(m).padStart(2, "0");

    onChange(`${yyyy}-${mm}-${dd}T${hh}:${minStr}`);
  };

  const currentTimeStr = selectedDate
    ? `${String(selectedDate.getHours()).padStart(2, "0")}:${String(selectedDate.getMinutes()).padStart(2, "0")}`
    : "12:00";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={`flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background font-semibold text-indigo-900 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
        >
          <span>{displayFormattedDateTime || placeholder}</span>
          <CalendarIcon className="h-4 w-4 opacity-60 ml-2" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3 bg-white shadow-xl rounded-xl border border-gray-200 space-y-3" align="start">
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
          onSelect={handleDateSelect}
          initialFocus
        />
        <div className="flex items-center justify-between pt-2 border-t border-gray-100 px-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
            <Clock className="h-3.5 w-3.5 text-indigo-600" />
            <span>Select Time:</span>
          </div>
          <input
            type="time"
            value={currentTimeStr}
            onChange={(e) => handleTimeChange(e.target.value)}
            className="h-8 rounded border border-gray-200 px-2 text-xs font-semibold text-gray-800 bg-gray-50 focus:bg-white focus:outline-none cursor-pointer"
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
