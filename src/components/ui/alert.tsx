import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Alert({
  tone = "error",
  children,
  className,
}: {
  tone?: "error" | "success" | "info";
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    error: "border-red-200 bg-red-50 text-red-700",
    success: "border-success/20 bg-success-bg text-success",
    info: "border-info/20 bg-info-bg text-info",
  };
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed", tones[tone], className)}
    >
      {children}
    </p>
  );
}
