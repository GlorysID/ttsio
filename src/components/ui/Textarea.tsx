"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ label, hint, error, id, className, ...props }, ref) {
    const generatedId = React.useId();
    const textareaId = id ?? generatedId;
    const describedBy = error
      ? `${textareaId}-error`
      : hint
        ? `${textareaId}-hint`
        : undefined;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={textareaId}
            className="mb-1.5 block text-[13px] font-bold text-ink"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "w-full resize-y rounded-md border bg-field px-3.5 py-3 text-[15px] text-ink transition-all duration-200 outline-none",
            "min-h-28 placeholder:text-ink-muted",
            "focus:border-teal-500 focus:bg-surface focus:ring-3 focus:ring-teal-50",
            "disabled:cursor-not-allowed disabled:opacity-60",
            error
              ? "border-danger-500 focus:border-danger-500 focus:ring-danger-50"
              : "border-transparent",
            className,
          )}
          {...props}
        />
        {error ? (
          <p id={`${textareaId}-error`} className="mt-1 text-xs font-semibold text-danger-500">
            {error}
          </p>
        ) : hint ? (
          <p id={`${textareaId}-hint`} className="mt-1 text-xs text-ink-secondary">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);