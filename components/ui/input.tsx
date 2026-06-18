"use client";

import { InputHTMLAttributes, forwardRef } from "react";
import clsx from "clsx";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label className="text-[13px] font-medium text-[#374151]">{label}</label>
        )}
        <input
          ref={ref}
          className={clsx(
            "w-full rounded-lg border bg-white px-3 py-2 text-[13px] text-[#111827] placeholder-[#9CA3AF] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] focus:border-[#1B3A8E]",
            error
              ? "border-red-400 focus:ring-red-400 focus:border-red-400"
              : "border-[#E5E7EB] hover:border-[#D1D5DB]",
            className
          )}
          {...props}
        />
        {error && <span className="text-[12px] text-red-500">{error}</span>}
      </div>
    );
  }
);

Input.displayName = "Input";
export default Input;
