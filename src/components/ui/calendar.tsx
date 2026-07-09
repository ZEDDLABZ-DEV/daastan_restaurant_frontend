import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker } from "react-day-picker"
import "react-day-picker/style.css"
import { cn } from "../../lib/utils"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-4 bg-background rounded-xl border border-accent/10 shadow-sm", className)}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-4",
        month_caption: "flex justify-center pt-2 relative items-center mb-2",
        caption_label: "text-sm font-semibold text-foreground",
        nav: "space-x-1 flex items-center absolute right-3 top-3 z-10",
        button_previous: "h-9 w-9 bg-transparent border border-accent/20 hover:bg-accent hover:text-accent-foreground rounded-lg p-0 opacity-70 hover:opacity-100 flex items-center justify-center transition-all cursor-pointer",
        button_next: "h-9 w-9 bg-transparent border border-accent/20 hover:bg-accent hover:text-accent-foreground rounded-lg p-0 opacity-70 hover:opacity-100 flex items-center justify-center transition-all cursor-pointer",
        month_grid: "w-full border-collapse space-y-1",
        weekdays: "flex justify-between border-b pb-1.5 mb-1.5 text-muted-foreground",
        weekday: "text-muted-foreground rounded-md w-9 font-normal text-[0.75rem] text-center capitalize",
        week: "flex justify-between w-full mt-1.5",
        day: "h-9 w-9 text-center text-sm p-0 relative flex items-center justify-center",
        day_button: "h-8 w-8 rounded-lg flex items-center justify-center hover:bg-accent hover:text-accent-foreground transition-all cursor-pointer font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        today: "text-primary font-bold bg-primary/10 border-2 border-primary/20",
        selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground rounded-lg font-bold shadow-md shadow-primary/20",
        outside: "day-outside text-muted-foreground opacity-30 pointer-events-none",
        disabled: "text-muted-foreground opacity-20 pointer-events-none",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        PreviousMonthButton: ({ className, ...props }) => (
          <button
            type="button"
            className={cn(
              "h-9 w-9 bg-transparent border border-accent/20 hover:bg-accent hover:text-accent-foreground rounded-lg p-0 opacity-70 hover:opacity-100 flex items-center justify-center transition-all cursor-pointer",
              className
            )}
            {...props}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ),
        NextMonthButton: ({ className, ...props }) => (
          <button
            type="button"
            className={cn(
              "h-9 w-9 bg-transparent border border-accent/20 hover:bg-accent hover:text-accent-foreground rounded-lg p-0 opacity-70 hover:opacity-100 flex items-center justify-center transition-all cursor-pointer",
              className
            )}
            {...props}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }