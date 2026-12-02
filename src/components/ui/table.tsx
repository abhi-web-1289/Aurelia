import type { ReactNode, TableHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function TableWrap({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export function Th({
  children,
  className,
  ...props
}: TableHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "border-b border-outline-variant px-4 py-3 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-secondary",
        className,
      )}
      {...props}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
  ...props
}: TableHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("border-b border-outline-variant/70 px-4 py-3 align-middle", className)} {...props}>
      {children}
    </td>
  );
}
