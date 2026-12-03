import Image from "next/image";
import Link from "next/link";
import { BedDouble, Bath, Ruler } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { QuickViewButton } from "@/components/property/quick-view-modal";
import { CompareButton } from "@/components/property/compare-button";
import { toggleSavedAction } from "@/server/actions/saved";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ListingCardData } from "@/lib/types";

const purposeLabel: Record<string, string> = {
  SALE: "For sale",
  RENT: "For rent",
  NEW: "New",
};

export function PropertyCard({
  listing,
  saved = false,
  canSave = false,
  className,
}: {
  listing: ListingCardData;
  saved?: boolean;
  canSave?: boolean;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "group overflow-hidden rounded-[22px] border border-outline-variant bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-container">
        <Link href={`/properties/${listing.id}`} aria-label={listing.title}>
          {listing.imageUrl ? (
            <Image
              src={listing.imageUrl}
              alt={listing.title}
              fill
              sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 92vw"
              className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="grid h-full place-items-center bg-gradient-to-br from-surface-container to-surface-container-high text-xs uppercase tracking-[0.2em] text-secondary">
              EstateX
            </div>
          )}
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge tone={listing.purpose === "RENT" ? "info" : "success"}>
            {purposeLabel[listing.purpose] ?? listing.purpose}
          </Badge>
          {listing.featured ? <Badge tone="warning">Featured</Badge> : null}
        </div>

        <div className="absolute right-3 top-3 flex gap-1.5">
          <QuickViewButton listing={listing} />
          {canSave ? (
            <form action={toggleSavedAction}>
              <input type="hidden" name="listingId" value={listing.id} />
              <button
                type="submit"
                aria-label={saved ? "Remove from favourites" : "Save residence"}
                title={saved ? "Remove from favourites" : "Save residence"}
                className={cn(
                  "grid size-9 place-items-center rounded-full border backdrop-blur transition-colors",
                  saved
                    ? "border-tertiary bg-tertiary text-white"
                    : "border-white/60 bg-white/85 text-primary hover:border-tertiary hover:text-tertiary",
                )}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill={saved ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.4 1.1 4.2 2.4h.1C11.1 6.1 12.5 5 14.5 5c3.3 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z" />
                </svg>
              </button>
            </form>
          ) : null}
          <CompareButton
            item={{
              id: listing.id,
              title: listing.title,
              location: listing.location,
              price: listing.price,
              beds: listing.beds,
              baths: listing.baths,
              areaSqFt: listing.areaSqFt,
              type: listing.type,
              purpose: listing.purpose,
              imageUrl: listing.imageUrl,
            }}
          />
        </div>
      </div>

      <div className="p-5">
        <p className="text-[0.64rem] font-medium uppercase tracking-[0.18em] text-tertiary">
          {listing.location}
        </p>
        <h3 className="mt-2 font-display text-xl leading-snug">
          <Link
            href={`/properties/${listing.id}`}
            className="hover:text-tertiary"
          >
            {listing.title}
          </Link>
        </h3>
        <p className="mt-2 text-lg font-semibold text-primary">
          {formatBDT(listing.price)}
        </p>
        <div className="mt-4 flex items-center gap-4 border-t border-outline-variant pt-4 text-xs text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <BedDouble className="size-4" strokeWidth={1.7} />
            {listing.beds ?? "—"} bd
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Bath className="size-4" strokeWidth={1.7} />
            {listing.baths ?? "—"} ba
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Ruler className="size-4" strokeWidth={1.7} />
            {listing.areaSqFt
              ? `${listing.areaSqFt.toLocaleString("en-IN")} sq ft`
              : "—"}
          </span>
        </div>
      </div>
    </article>
  );
}
