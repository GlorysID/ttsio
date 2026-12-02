import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  /** Add the springy hover lift used across the app. */
  hover?: boolean;
  /** Remove the default padding when children manage their own layout. */
  flush?: boolean;
  as?: "div" | "article" | "section" | "li";
}

export function Card({
  hover = false,
  flush = false,
  as = "div",
  className,
  children,
  ...props
}: CardProps) {
  const Tag = as as React.ElementType;

  return (
    <Tag
      className={cn(
        "rounded-card border border-line bg-surface shadow-sm",
        !flush && "p-5 sm:p-6",
        hover &&
          "transition-all duration-200 ease-out hover:-translate-y-1 hover:border-line hover:shadow-hover",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}