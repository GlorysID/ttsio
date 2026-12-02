import * as React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "teal"
  | "outline"
  | "ghost"
  | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const SECONDARY =
  "bg-teal-500 text-white shadow-[0_4px_0_var(--color-teal-700)] hover:bg-teal-600 hover:-translate-y-0.5 hover:shadow-[0_6px_0_var(--color-teal-700)] active:translate-y-1 active:shadow-[0_1px_0_var(--color-teal-700)]";

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-700 text-white shadow-brand hover:bg-brand-800 hover:-translate-y-0.5 active:translate-y-0.5",
  secondary: SECONDARY,
  // Legacy alias of secondary (still used by SettingsPanels).
  teal: SECONDARY,
  outline:
    "border-[1.5px] border-line-strong bg-surface text-ink hover:bg-page active:translate-y-0.5",
  ghost: "bg-transparent text-ink-secondary hover:bg-page hover:text-ink",
  danger:
    "bg-danger-500 text-white shadow-[0_4px_0_var(--color-danger-600)] hover:bg-danger-600 hover:-translate-y-0.5 hover:shadow-[0_6px_0_var(--color-danger-600)] active:translate-y-1 active:shadow-[0_1px_0_var(--color-danger-600)]",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm gap-1.5",
  md: "h-11 px-6 text-[15px] gap-2",
  lg: "h-14 px-8 text-base gap-2.5",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /** Renders a Next <Link> with the same styling instead of a <button>. */
  href?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      loading = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      href,
      className,
      children,
      disabled,
      type = "button",
      ...props
    },
    ref,
  ) {
    const off = disabled || loading;
    const classes = cn(
      "inline-flex select-none items-center justify-center rounded-pill font-bold transition-all duration-150 ease-out",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500",
      "disabled:pointer-events-none disabled:opacity-55 aria-disabled:pointer-events-none aria-disabled:opacity-55",
      VARIANT[variant],
      SIZE[size],
      fullWidth && "w-full",
      className,
    );
    const content = (
      <>
        {loading ? (
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        {children}
        {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </>
    );

    if (href) {
      // Forward only aria-* to the anchor; button-only attributes don't apply.
      const aria = Object.fromEntries(
        Object.entries(props).filter(([k]) => k.startsWith("aria-")),
      );
      return (
        <Link
          {...aria}
          href={href}
          aria-disabled={off || undefined}
          aria-busy={loading || undefined}
          tabIndex={off ? -1 : undefined}
          className={classes}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        disabled={off}
        aria-busy={loading || undefined}
        className={classes}
        {...props}
      >
        {content}
      </button>
    );
  },
);
