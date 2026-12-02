"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input(
    { label, hint, error, leftIcon, rightSlot, id, className, ...props },
    ref,
  ) {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const describedBy = error
      ? `${inputId}-error`
      : hint
        ? `${inputId}-hint`
        : undefined;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-[13px] font-bold text-ink"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3.5 flex text-ink-secondary [&>svg]:size-4">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              "h-11 w-full rounded-md border bg-field px-3.5 text-[15px] text-ink transition-all duration-200",
              "placeholder:text-ink-muted",
              "focus:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
              "disabled:cursor-not-allowed disabled:opacity-60",
              leftIcon && "pl-10",
              rightSlot && "pr-11",
              error
                ? "border-danger-500"
                : "border-transparent",
              className,
            )}
            {...props}
          />
          {rightSlot && (
            <span className="absolute right-3.5 flex items-center">
              {rightSlot}
            </span>
          )}
        </div>
        {error ? (
          <p id={`${inputId}-error`} className="mt-1 text-xs font-semibold text-danger-500">
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="mt-1 text-xs text-ink-secondary">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);