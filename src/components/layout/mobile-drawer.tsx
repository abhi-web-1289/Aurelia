"use client";

import type { ReactNode } from "react";
import { useUiStore } from "@/stores/ui";
import { cn } from "@/lib/utils";

export function MobileDrawer({ children }: { children: ReactNode }) {
  const open = useUiStore((state) => state.mobileNavOpen);
  const setOpen = useUiStore((state) => state.setMobileNavOpen);

  return (
    <div className={cn("fixed inset-0 z-[70] lg:hidden", open ? "pointer-events-auto" : "pointer-events-none")}>
      <button
        type="button"
        aria-label="Close navigation"
        onClick={() => setOpen(false)}
        className={cn(
          "absolute inset-0 bg-deep-black/50 backdrop-blur-sm transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        className={cn(
          "absolute inset-y-0 left-0 transition-transform duration-300 ease-luxe",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {children}
      </div>
    </div>
  );
}
