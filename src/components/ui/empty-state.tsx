import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid place-items-center px-6 py-14 text-center", className)}>
      <div className="max-w-md">
        <span className="mx-auto block size-2 rotate-45 bg-tertiary" aria-hidden />
        <h3 className="mt-5 text-xl">{title}</h3>
        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-secondary">{description}</p>
        ) : null}
        {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
      </div>
    </div>
  );
}
