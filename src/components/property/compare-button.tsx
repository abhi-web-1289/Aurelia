"use client";

import { GitCompareArrows } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCompareStore, type CompareItem } from "@/stores/compare";
import { useToast } from "@/components/ui/toast";

export function CompareButton({
  item,
  className,
}: {
  item: CompareItem;
  className?: string;
}) {
  const items = useCompareStore((state) => state.items);
  const toggle = useCompareStore((state) => state.toggle);
  const { toast } = useToast();
  const active = items.some((entry) => entry.id === item.id);

  return (
    <button
      type="button"
      onClick={() => {
        const result = toggle(item);
        if (!result.ok && result.message) toast(result.message, "error");
        else toast(active ? "Removed from comparison." : "Added to comparison.", "success");
      }}
      aria-pressed={active}
      title={active ? "Remove from compare" : "Add to compare"}
      className={cn(
        "grid size-9 place-items-center rounded-full border backdrop-blur transition-colors",
        active
          ? "border-tertiary bg-tertiary text-white"
          : "border-white/60 bg-white/85 text-primary hover:border-tertiary hover:text-tertiary",
        className,
      )}
    >
      <GitCompareArrows className="size-4" />
    </button>
  );
}
