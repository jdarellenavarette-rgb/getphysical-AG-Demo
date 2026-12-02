import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

/** Empty / no-results state: an icon, one line of explanation and at most one action (same pattern as mobile). */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon size={20} aria-hidden />
      </span>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-lg bg-muted", className)} />;
}

export function Notice({
  tone,
  children,
  role = "status",
}: {
  tone: "success" | "danger" | "warning";
  children: ReactNode;
  role?: "status" | "alert" | "note";
}) {
  const tones = {
    success: "bg-success-muted text-success",
    danger: "bg-danger-muted text-danger",
    warning: "bg-warning-muted text-warning",
  };
  return (
    <div role={role} className={cn("rounded-lg px-3.5 py-2.5 text-sm font-medium", tones[tone])}>
      {children}
    </div>
  );
}

/** One size for every page title: 24px on a phone, 28px from a laptop up. */
export const pageTitle = "text-2xl leading-tight text-balance lg:text-[1.75rem]";
/** Headline numbers. They shrink a step on a phone so a peso amount fits a half-width card. */
export const statValue = "font-display mt-1.5 text-[1.375rem] leading-tight tabular-nums sm:text-2xl lg:text-[1.75rem]";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 lg:mb-6">
      <div className="min-w-0">
        <h1 className={pageTitle}>{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-pretty text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-xs lg:p-5">
      <p className="text-[0.8125rem] leading-snug font-medium text-pretty text-muted-foreground">{label}</p>
      <p className={statValue}>{value}</p>
      {hint && <p className="mt-1 text-[0.8125rem] leading-snug text-pretty text-muted-foreground">{hint}</p>}
    </div>
  );
}
