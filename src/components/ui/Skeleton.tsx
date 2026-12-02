import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Circular skeleton, e.g. for avatars. */
  circle?: boolean;
  width?: string | number;
  height?: string | number;
}

export function Skeleton({
  circle = false,
  width,
  height,
  className,
  style,
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-shimmer rounded-md bg-[length:200%_100%]",
        "bg-[linear-gradient(90deg,var(--color-line-subtle)_25%,var(--color-line)_50%,var(--color-line-subtle)_75%)]",
        circle && "rounded-full",
        className,
      )}
      style={{ width, height, ...style }}
      {...props}
    />
  );
}