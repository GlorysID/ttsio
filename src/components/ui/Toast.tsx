"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type ToastTone = "success" | "info" | "warning" | "danger";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  duration: number;
}

interface ToastContextValue {
  toast: (input: {
    title: string;
    description?: string;
    tone?: ToastTone;
    duration?: number;
  }) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast harus dipakai di dalam <ToastProvider>");
  return ctx;
}

const TONE: Record<
  ToastTone,
  { icon: React.ReactNode; accent: string }
> = {
  success: {
    icon: <CheckCircle2 className="size-5 text-success-500" />,
    accent: "bg-success-500",
  },
  info: {
    icon: <Info className="size-5 text-teal-500" />,
    accent: "bg-teal-500",
  },
  warning: {
    icon: <AlertTriangle className="size-5 text-gold-500" />,
    accent: "bg-gold-500",
  },
  danger: {
    icon: <XCircle className="size-5 text-danger-500" />,
    accent: "bg-danger-500",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = React.useCallback<ToastContextValue["toast"]>(
    ({ title, description, tone = "info", duration = 4000 }) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((current) => [
        ...current,
        { id, title, description, tone, duration },
      ]);
      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss],
  );

  const value = React.useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-label="Notifikasi"
        className="pointer-events-none fixed inset-x-0 top-4 z-200 flex flex-col items-center gap-2 px-4 sm:top-5 sm:right-5 sm:left-auto sm:items-end"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-card border border-line bg-surface py-3 pr-10 pl-4 shadow-modal"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-y-0 left-0 w-1",
                  TONE[item.tone].accent,
                )}
              />
              <span className="mt-0.5 shrink-0">{TONE[item.tone].icon}</span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink">{item.title}</p>
                {item.description && (
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Tutup notifikasi"
                className="absolute top-2.5 right-2.5 flex size-6 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-page hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

/** Convenience alias so `<Toaster />` can wrap a tree directly. */
export function Toaster({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}