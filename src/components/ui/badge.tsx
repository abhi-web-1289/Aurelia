import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { statusTone, type StatusTone } from "@/lib/constants";
import { titleCase } from "@/lib/format";

const tones: Record<StatusTone, string> = {
  neutral: "border-outline-variant bg-surface-container text-secondary",
  success: "border-success/20 bg-success-bg text-success",
  warning: "border-warning/20 bg-warning-bg text-warning",
  danger: "border-red-200 bg-red-50 text-red-700",
  info: "border-info/20 bg-info-bg text-info",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: StatusTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.1em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  return (
    <Badge tone={statusTone(status)} className={className}>
      {label ?? titleCase(status)}
    </Badge>
  );
}
