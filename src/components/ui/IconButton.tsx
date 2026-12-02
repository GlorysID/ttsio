import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type IconButtonVariant =
  | "solid"
  | "soft"
  | "outline"
  | "ghost"
  | "danger";
export type IconButtonSize = "sm" | "md" | "lg";

const VARIANT: Record<IconButtonVariant, string> = {
  solid: "bg-brand-700 text-white hover:bg-brand-800",
  soft: "bg-brand-50 text-brand-600 hover:bg-surface hover:shadow-card",
  outline:
    "border border-line bg-surface text-ink-secondary hover:border-line hover:bg-page hover:text-ink",
  ghost: "bg-transparent text-ink-secondary hover:bg-page hover:text-ink",
  danger: "bg-danger-50 text-danger-500 hover:bg-danger-500 hover:text-white",
};

const SIZE: Record<IconButtonSize, string> = {
  sm: "size-8 rounded-[10px]",
  md: "size-10 rounded-xl",
  lg: "size-12 rounded-card",
};

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  /** Required for a11y — announced to screen readers. */
  label: string;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    {
      variant = "outline",
      size = "md",
      label,
      className,
      children,
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={cn(
          "inline-flex shrink-0 items-center justify-center transition-all duration-150 ease-out",
          "focus-visible:outline-2.5 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
          "active:scale-95 disabled:pointer-events-none disabled:opacity-55",
          VARIANT[variant],
          SIZE[size],
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);