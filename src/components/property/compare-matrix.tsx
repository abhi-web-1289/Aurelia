"use client";

import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { useCompareStore } from "@/stores/compare";
import { formatBDT } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export function CompareMatrix() {
  const items = useCompareStore((state) => state.items);
  const remove = useCompareStore((state) => state.remove);
  const clear = useCompareStore((state) => state.clear);

  if (items.length === 0) {
    return (
      <EmptyState
        title="No residences in the comparison matrix"
        description="Use the compare icon on any property card to line up to four homes side by side."
        action={<Button href="/properties" size="sm">Browse properties</Button>}
      />
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs text-secondary">
          Comparing {items.length} of 4 residences. Selection is stored in this browser only.
        </p>
        <button
          type="button"
          onClick={clear}
          className="text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-secondary hover:text-primary"
        >
          Clear all
        </button>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-outline-variant bg-white">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr>
              <th className="w-36 border-b border-outline-variant px-4 py-3 text-[0.6rem] uppercase tracking-[0.14em] text-secondary">
                Residence
              </th>
              {items.map((item) => (
                <th key={item.id} className="border-b border-outline-variant px-4 py-3">
                  <div className="relative mb-2 aspect-[4/3] overflow-hidden rounded-lg bg-surface-container">
                    {item.imageUrl ? (
                      <Image src={item.imageUrl} alt={item.title} fill sizes="200px" className="object-cover" />
                    ) : null}
                    <button
                      type="button"
                      onClick={() => remove(item.id)}
                      aria-label={`Remove ${item.title} from comparison`}
                      className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-white/90 text-primary"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                  <Link href={`/properties/${item.id}`} className="font-display text-base hover:text-tertiary">
                    {item.title}
                  </Link>
                  <p className="mt-1 text-[0.65rem] font-normal uppercase tracking-[0.1em] text-secondary">
                    {item.location}
                  </p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              { label: "Price", render: (item: (typeof items)[number]) => formatBDT(item.price) },
              { label: "Purpose", render: (item: (typeof items)[number]) => item.purpose },
              { label: "Type", render: (item: (typeof items)[number]) => item.type },
              { label: "Bedrooms", render: (item: (typeof items)[number]) => item.beds ?? "—" },
              { label: "Bathrooms", render: (item: (typeof items)[number]) => item.baths ?? "—" },
              {
                label: "Area",
                render: (item: (typeof items)[number]) =>
                  item.areaSqFt ? `${item.areaSqFt.toLocaleString("en-IN")} sq ft` : "—",
              },
            ].map((row) => (
              <tr key={row.label}>
                <td className="border-b border-outline-variant/70 px-4 py-3 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                  {row.label}
                </td>
                {items.map((item) => (
                  <td key={item.id} className="border-b border-outline-variant/70 px-4 py-3">
                    {row.render(item)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
