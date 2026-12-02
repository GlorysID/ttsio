"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options?: SelectOption[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    { label, hint, error, options, id, className, children, ...props },
    ref,
  ) {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;
    const describedBy = error
      ? `${selectId}-error`
      : hint
        ? `${selectId}-hint`
        : undefined;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
            className="mb-1.5 block text-[13px] font-bold text-ink"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              "h-11 w-full appearance-none rounded-md border bg-field pr-10 pl-3.5 text-[15px] font-semibold text-ink transition-all duration-200 outline-none",
              "focus:border-teal-500 focus:bg-surface focus:ring-3 focus:ring-teal-50",
              "disabled:cursor-not-allowed disabled:opacity-60",
              error
                ? "border-danger-500 focus:border-danger-500 focus:ring-danger-50"
                : "border-transparent",
              className,
            )}
            {...props}
          >
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-secondary"
          />
        </div>
        {error ? (
          <p id={`${selectId}-error`} className="mt-1 text-xs font-semibold text-danger-500">
            {error}
          </p>
        ) : hint ? (
          <p id={`${selectId}-hint`} className="mt-1 text-xs text-ink-secondary">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);