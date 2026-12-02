import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type AvatarSize = "xs" | "sm" | "md" | "lg";

const SIZE: Record<AvatarSize, string> = {
  xs: "size-8 text-[11px]",
  sm: "size-9 text-xs",
  md: "size-11 text-sm",
  lg: "size-16 text-lg",
};

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  name: string;
  src?: string;
  size?: AvatarSize;
  /** Ring highlight for podium / leaderboard placement. */
  ring?: "none" | "gold" | "brand" | "teal";
}

const RING: Record<NonNullable<AvatarProps["ring"]>, string> = {
  none: "border-line",
  gold: "border-gold-500",
  brand: "border-brand-500",
  teal: "border-teal-500",
};

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

export function Avatar({
  name,
  src,
  size = "md",
  ring = "none",
  className,
  ...props
}: AvatarProps) {
  return (
    <div
      role="img"
      aria-label={name}
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-brand-50 font-extrabold text-brand-600",
        SIZE[size],
        RING[ring],
        className,
      )}
      {...props}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{initials(name)}</span>
      )}
    </div>
  );
}