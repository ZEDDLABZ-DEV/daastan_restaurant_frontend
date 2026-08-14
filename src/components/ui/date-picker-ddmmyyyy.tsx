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
  const [activeTab, setActiveTab] = React.useState<"date" | "time">("date");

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

  const displayFormattedDate = selectedDate
    ? format(selectedDate, "dd/MM/yyyy")
    : "";
  const displayFormattedTime = selectedDate
    ? format(selectedDate, "hh:mm a")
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
    setActiveTab("time"); // Automatically move to Time tab after date selection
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

  const handleHourMinuteAmPm = (h12: number, minNum: number, ampm: "AM" | "PM") => {
    const baseDate = selectedDate || new Date();
    let h24 = h12 % 12;
    if (ampm === "PM") h24 += 12;

    const yyyy = baseDate.getFullYear();
    const mm = String(baseDate.getMonth() + 1).padStart(2, "0");
    const dd = String(baseDate.getDate()).padStart(2, "0");
    const hh = String(h24).padStart(2, "0");
    const minStr = String(minNum).padStart(2, "0");

    onChange(`${yyyy}-${mm}-${dd}T${hh}:${minStr}`);
  };

  const current24Hour = selectedDate ? selectedDate.getHours() : 12;
  const currentMinute = selectedDate ? selectedDate.getMinutes() : 0;
  const current12Hour = current24Hour % 12 === 0 ? 12 : current24Hour % 12;
  const currentAmPm: "AM" | "PM" = current24Hour >= 12 ? "PM" : "AM";
  const currentTimeStr = selectedDate
    ? `${String(current24Hour).padStart(2, "0")}:${String(currentMinute).padStart(2, "0")}`
    : "12:00";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div
          className={`inline-flex h-10 w-full items-center justify-between rounded-md border border-input bg-background p-1 text-sm ring-offset-background font-semibold text-indigo-900 shadow-sm transition-colors hover:bg-slate-50 ${disabled ? "opacity-50 cursor-not-allowed" : ""} ${className}`}
        >
          {selectedDate ? (
            <div className="flex items-center w-full justify-between gap-1 text-xs">
              <button
                type="button"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab("date");
                  setOpen(true);
                }}
                className="flex items-center gap-1.5 px-2 py-1 rounded hover:bg-indigo-50 hover:text-indigo-700 transition-all font-bold"
                title="Click to pick date"
              >
                <CalendarIcon className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span>{displayFormattedDate}</span>
              </button>
              <span className="text-gray-300 font-normal">|</span>
              <button
                type="button"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab("time");
                  setOpen(true);
                }}
                className="flex items-center gap-1.5 px-2 py-1 rounded hover:bg-indigo-50 hover:text-indigo-700 transition-all font-extrabold text-indigo-950"
                title="Click to pick time"
              >
                <Clock className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span>{displayFormattedTime}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setActiveTab("date");
                setOpen(true);
              }}
              className="flex items-center justify-between w-full px-2 text-xs font-semibold text-gray-500"
            >
              <span>{placeholder}</span>
              <CalendarIcon className="h-4 w-4 opacity-60 ml-2" />
            </button>
          )}
        </div>
      </PopoverTrigger>

      <PopoverContent className="w-[310px] p-3 bg-white shadow-2xl rounded-2xl border border-gray-200 space-y-3" align="start">
        {/* Tab Headers */}
        <div className="flex items-center justify-between bg-gray-100 p-1 rounded-xl border border-gray-200">
          <button
            type="button"
            onClick={() => setActiveTab("date")}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === "date"
                ? "bg-white text-indigo-950 shadow-sm border border-gray-200"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <CalendarIcon className="h-3.5 w-3.5 text-indigo-600" />
            Date Picker
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("time")}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              activeTab === "time"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Time Picker
          </button>
        </div>

        {activeTab === "date" ? (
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
        ) : (
          /* Time Picker Tab */
          <div className="space-y-3 py-1">
            <div className="text-center font-extrabold text-xs text-indigo-950 uppercase tracking-wider bg-indigo-50/70 py-1.5 rounded-lg border border-indigo-100">
              Set Event Time ({displayFormattedTime || "12:00 PM"})
            </div>

            {/* Hour, Minute, AM/PM Pickers */}
            <div className="flex items-center justify-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              <div className="flex flex-col items-center gap-1">
                <span className="text-[10px] font-bold text-gray-500">HOUR</span>
                <select
                  value={current12Hour}
                  onChange={(e) =>
                    handleHourMinuteAmPm(
                      Number(e.target.value),
                      currentMinute,
                      currentAmPm,
                    )
                  }
                  className="h-9 px-2 rounded-lg border border-gray-300 font-extrabold text-sm bg-white text-indigo-950 focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-sm"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}
                    </option>
                  ))}
                </select>
              </div>

              <span className="font-extrabold text-lg text-gray-400 mt-4">:</span>

              <div className="flex flex-col items-center gap-1">
                <span className="text-[10px] font-bold text-gray-500">MINUTE</span>
                <select
                  value={currentMinute}
                  onChange={(e) =>
                    handleHourMinuteAmPm(
                      current12Hour,
                      Number(e.target.value),
                      currentAmPm,
                    )
                  }
                  className="h-9 px-2 rounded-lg border border-gray-300 font-extrabold text-sm bg-white text-indigo-950 focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-sm"
                >
                  {Array.from({ length: 12 }, (_, i) => i * 5).map((m) => (
                    <option key={m} value={m}>
                      {String(m).padStart(2, "0")}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col items-center gap-1 ml-1">
                <span className="text-[10px] font-bold text-gray-500">PERIOD</span>
                <button
                  type="button"
                  onClick={() =>
                    handleHourMinuteAmPm(
                      current12Hour,
                      currentMinute,
                      currentAmPm === "AM" ? "PM" : "AM",
                    )
                  }
                  className="h-9 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs transition-all shadow-sm"
                >
                  {currentAmPm}
                </button>
              </div>
            </div>

            {/* Common Time Presets */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Quick Time Presets:
              </span>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { label: "08:00 AM", h: 8, m: 0, ap: "AM" },
                  { label: "10:00 AM", h: 10, m: 0, ap: "AM" },
                  { label: "12:00 PM", h: 12, m: 0, ap: "PM" },
                  { label: "01:00 PM", h: 1, m: 0, ap: "PM" },
                  { label: "04:00 PM", h: 4, m: 0, ap: "PM" },
                  { label: "06:00 PM", h: 6, m: 0, ap: "PM" },
                  { label: "08:00 PM", h: 8, m: 0, ap: "PM" },
                  { label: "10:00 PM", h: 10, m: 0, ap: "PM" },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      handleHourMinuteAmPm(preset.h, preset.m, preset.ap as any)
                    }
                    className="py-1 px-1 rounded-md border border-gray-200 bg-gray-50 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 text-[10px] font-bold transition-all text-center"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-600">
                <span>Exact Time Input:</span>
                <input
                  type="time"
                  value={currentTimeStr}
                  onChange={(e) => handleTimeChange(e.target.value)}
                  className="h-7 rounded border border-gray-300 px-1.5 text-xs font-bold text-gray-900 bg-white focus:outline-none cursor-pointer"
                />
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-sm transition-all"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
