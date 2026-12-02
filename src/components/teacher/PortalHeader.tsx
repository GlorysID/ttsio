import * as React from "react";
import { PageHeader } from "@/components/ui/PageHeader";

/** Topbar used by the teacher portal screens: breadcrumb + title + actions. */
export function PortalHeader({
  breadcrumb,
  title,
  children,
}: {
  breadcrumb: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-7">
      <p className="mb-1 text-xs font-bold tracking-wide text-ink-secondary uppercase">
        {breadcrumb}
      </p>
      <PageHeader
        title={title}
        actions={
          children ? (
            <div className="flex flex-wrap items-center gap-3.5">{children}</div>
          ) : undefined
        }
      />
    </div>
  );
}

/** Stat card in the mockup style (label, number, caption, tinted icon square). */
export function AdminStat({
  label,
  value,
  icon,
  iconClass,
  caption,
  captionClass,
  children,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  iconClass: string;
  caption?: React.ReactNode;
  captionClass?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between rounded-[18px] border border-line bg-surface p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[11px] font-extrabold tracking-[0.05em] text-ink-secondary uppercase">
          {label}
        </span>
        <span
          className={`flex size-8 items-center justify-center rounded-md [&>svg]:size-4 ${iconClass}`}
        >
          {icon}
        </span>
      </div>
      <div className="mb-1.5 font-display text-[26px] font-black whitespace-nowrap text-ink">
        {value}
      </div>
      {children}
      {caption && (
        <div className={`text-xs font-bold ${captionClass ?? ""}`}>
          {caption}
        </div>
      )}
    </div>
  );
}
