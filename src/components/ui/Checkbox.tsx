"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface CheckboxProps {
  label?: React.ReactNode;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export function Checkbox({
  label,
  description,
  checked,
  onCheckedChange,
  disabled = false,
  id,
  className,
}: CheckboxProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  return (
    <div className={cn("flex items-start gap-3", className)}>
      <span className="relative mt-0.5 flex shrink-0 items-center">
        <input
          type="checkbox"
          id={inputId}
          checked={checked}
          disabled={disabled}
          onChange={(event) => onCheckedChange(event.target.checked)}
          className="peer size-[18px] cursor-pointer appearance-none rounded-[6px] border-2 border-line bg-surface transition-all duration-150 checked:border-brand-500 checked:bg-brand-500 focus-visible:outline-2.5 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <Check
          aria-hidden="true"
          strokeWidth={3.5}
          className="pointer-events-none absolute inset-0 m-auto size-3 scale-50 text-white opacity-0 transition-all duration-150 peer-checked:scale-100 peer-checked:opacity-100"
        />
      </span>
      {(label || description) && (
        <label htmlFor={inputId} className="cursor-pointer select-none">
          {label && (
            <span className="block text-sm font-semibold text-ink">
              {label}
            </span>
          )}
          {description && (
            <span className="block text-xs text-ink-secondary">
              {description}
            </span>
          )}
        </label>
      )}
    </div>
  );
}