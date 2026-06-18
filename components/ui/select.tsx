"use client";

import { SelectHTMLAttributes, forwardRef } from "react";
import clsx from "clsx";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { label: string; value: string }[];
  placeholder?: string;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, placeholder, className, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label className="text-[13px] font-medium text-[#374151]">{label}</label>
        )}
        <select
          ref={ref}
          className={clsx(
            "w-full rounded-lg border bg-white px-3 py-2 text-[13px] text-[#111827] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] focus:border-[#1B3A8E]",
            error ? "border-red-400" : "border-[#E5E7EB] hover:border-[#D1D5DB]",
            className
          )}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        {error && <span className="text-[12px] text-red-500">{error}</span>}
      </div>
    );
  }
);

Select.displayName = "Select";
export default Select;
