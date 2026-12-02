import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge conditional class names and de-duplicate conflicting Tailwind utilities.
 *
 * cn("px-2", cond && "px-4", { "text-brand-500": active })
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}