import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        "rounded-[22px] border border-outline-variant bg-white/80 shadow-soft backdrop-blur-sm",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant px-5 py-4 sm:px-6",
        className,
      )}
    >
      <div>
        <h2 className="text-lg leading-tight">{title}</h2>
        {description ? (
          <p className="mt-1 text-xs leading-relaxed text-secondary">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function CardBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("px-5 py-4 sm:px-6 sm:py-5", className)}>{children}</div>;
}
