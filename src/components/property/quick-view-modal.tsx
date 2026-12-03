"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Expand } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/format";
import type { ListingCardData } from "@/lib/types";

export function QuickViewButton({ listing }: { listing: ListingCardData }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Quick view"
        title="Quick view"
        className="grid size-9 place-items-center rounded-full border border-white/60 bg-white/85 text-primary backdrop-blur transition-colors hover:border-tertiary hover:text-tertiary"
      >
        <Expand className="size-4" />
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={listing.title}
        description={listing.location}
        className="max-w-3xl"
      >
        <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-surface-container">
          {listing.imageUrl ? (
            <Image
              src={listing.imageUrl}
              alt={listing.title}
              fill
              sizes="(min-width: 768px) 720px, 90vw"
              className="object-cover"
            />
          ) : (
            <div className="grid h-full place-items-center text-sm text-secondary">
              No photograph available
            </div>
          )}
        </div>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[0.68rem] uppercase tracking-[0.18em] text-tertiary">
              {listing.purpose === "RENT"
                ? "For rent"
                : listing.purpose === "NEW"
                  ? "New development"
                  : "For sale"}
            </p>
            <p className="mt-1 font-display text-2xl">
              {formatBDT(listing.price)}
            </p>
          </div>
          <div className="flex gap-4 text-sm text-secondary">
            <span>{listing.beds ?? "—"} beds</span>
            <span>{listing.baths ?? "—"} baths</span>
            <span>
              {listing.areaSqFt
                ? `${listing.areaSqFt.toLocaleString("en-IN")} sq ft`
                : "—"}
            </span>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-secondary">
          {listing.type} ·{" "}
          {listing.sellerName
            ? `Presented by ${listing.sellerName}`
            : "EstateX"}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href={`/properties/${listing.id}`}>View full listing</Button>
          <Button href={`/properties/${listing.id}`} variant="ghost">
            Book a tour
          </Button>
        </div>
        <p className="mt-4 text-[0.7rem] text-secondary">
          <Link
            href={`/properties/${listing.id}`}
            className="underline underline-offset-4"
          >
            Open the dedicated property page
          </Link>{" "}
          for documents, advisor details and the full gallery.
        </p>
      </Modal>
    </>
  );
}
