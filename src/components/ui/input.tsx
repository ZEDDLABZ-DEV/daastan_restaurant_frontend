import * as React from "react";

import { cn } from "../../lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, onFocus, onClick, onChange, ...props }, ref) => {
    const isNumberInput =
      type === "number" ||
      props.inputMode === "numeric" ||
      props.inputMode === "decimal";

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      if (
        isNumberInput ||
        e.target.value === "0" ||
        e.target.value === "0.00" ||
        e.target.value === "0.0"
      ) {
        e.target.select();
      }
      onFocus?.(e);
    };

    const handleClick = (e: React.MouseEvent<HTMLInputElement>) => {
      if (
        isNumberInput ||
        e.currentTarget.value === "0" ||
        e.currentTarget.value === "0.00" ||
        e.currentTarget.value === "0.0"
      ) {
        e.currentTarget.select();
      }
      onClick?.(e);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (
        isNumberInput ||
        (type !== "text" && !isNaN(Number(e.target.value)))
      ) {
        let val = e.target.value;
        // If value starts with 0 followed by digits (and not 0.xx), e.g. "05" or "0150"
        if (val.length > 1 && val.startsWith("0") && !val.startsWith("0.")) {
          val = val.replace(/^0+/, "");
          if (val === "") val = "0";
          e.target.value = val;
        }
      }
      onChange?.(e);
    };

    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={ref}
        onFocus={handleFocus}
        onClick={handleClick}
        onChange={handleChange}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
