"use client";

import { useActionState, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Pencil, Plus, Send, Trash2 } from "lucide-react";
import {
  createListingAction,
  deleteListingAction,
  submitListingAction,
  updateListingAction,
} from "@/server/actions/listings";
import { idleState } from "@/lib/types";
import type { SellerListing } from "@/server/queries/listings";
import type { Option } from "@/lib/types";
import { LISTING_TYPES } from "@/lib/constants";
import { formatBDT, formatDate } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { StatusBadge } from "@/components/ui/badge";
import { Checkbox, FormField, Input, Select, Textarea } from "@/components/ui/form-field";
import { TableWrap, Td, Th } from "@/components/ui/table";

function ListingForm({
  listing,
  neighborhoods,
  onDone,
}: {
  listing: SellerListing | null;
  neighborhoods: Option[];
  onDone: () => void;
}) {
  const action = listing ? updateListingAction : createListingAction;
  const [state, formAction, pending] = useActionState(action, idleState);

  useEffect(() => {
    if (state.ok) onDone();
  }, [state.ok, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}
      {listing ? <input type="hidden" name="id" value={listing.id} /> : null}

      <FormField label="Listing title" htmlFor="listing-title" error={state.fieldErrors?.title?.[0]}>
        <Input id="listing-title" name="title" defaultValue={listing?.title ?? ""} required />
      </FormField>

      <FormField label="Description" htmlFor="listing-description" error={state.fieldErrors?.description?.[0]}>
        <Textarea
          id="listing-description"
          name="description"
          rows={4}
          defaultValue={listing?.description ?? ""}
          required
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Purpose" htmlFor="listing-purpose" error={state.fieldErrors?.purpose?.[0]}>
          <Select id="listing-purpose" name="purpose" defaultValue={listing?.purpose ?? "SALE"}>
            <option value="SALE">For sale</option>
            <option value="RENT">For rent</option>
            <option value="NEW">New development</option>
          </Select>
        </FormField>
        <FormField label="Property type" htmlFor="listing-type" error={state.fieldErrors?.type?.[0]}>
          <Select id="listing-type" name="type" defaultValue={listing?.type ?? "Apartment"}>
            {LISTING_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Price (BDT)" htmlFor="listing-price" error={state.fieldErrors?.price?.[0]}>
          <Input
            id="listing-price"
            name="price"
            type="number"
            min="0"
            step="1000"
            defaultValue={listing?.price ?? ""}
            required
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Neighborhood" htmlFor="listing-neighborhood" error={state.fieldErrors?.neighborhoodId?.[0]}>
          <Select id="listing-neighborhood" name="neighborhoodId" defaultValue={listing?.neighborhoodId ?? ""}>
            <option value="">Unassigned</option>
            {neighborhoods.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="View" htmlFor="listing-view" error={state.fieldErrors?.view?.[0]}>
          <Input id="listing-view" name="view" defaultValue={listing?.view ?? ""} placeholder="Panoramic lake sunset" />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <FormField label="Beds" htmlFor="listing-beds" error={state.fieldErrors?.beds?.[0]}>
          <Input id="listing-beds" name="beds" type="number" min="0" defaultValue={listing?.beds ?? ""} />
        </FormField>
        <FormField label="Baths" htmlFor="listing-baths" error={state.fieldErrors?.baths?.[0]}>
          <Input id="listing-baths" name="baths" type="number" min="0" defaultValue={listing?.baths ?? ""} />
        </FormField>
        <FormField label="Area (sq ft)" htmlFor="listing-area" error={state.fieldErrors?.areaSqFt?.[0]}>
          <Input id="listing-area" name="areaSqFt" type="number" min="0" defaultValue={listing?.areaSqFt ?? ""} />
        </FormField>
        <FormField label="Est. year" htmlFor="listing-year" error={state.fieldErrors?.estYear?.[0]}>
          <Input id="listing-year" name="estYear" type="number" min="1800" max="2100" defaultValue={listing?.estYear ?? ""} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Lot size" htmlFor="listing-lot" error={state.fieldErrors?.lotSize?.[0]}>
          <Input id="listing-lot" name="lotSize" defaultValue={listing?.lotSize ?? ""} placeholder="12 Katha" />
        </FormField>
        <FormField label="HOA / service (BDT)" htmlFor="listing-hoa" error={state.fieldErrors?.hoa?.[0]}>
          <Input id="listing-hoa" name="hoa" type="number" min="0" defaultValue={listing?.hoa ?? ""} />
        </FormField>
        <div className="flex items-end pb-2.5">
          <Checkbox name="pool" label="Private pool" defaultChecked={listing?.pool ?? false} />
        </div>
      </div>

      <FormField
        label="Amenities"
        htmlFor="listing-amenities"
        hint="One per line or comma separated."
        error={state.fieldErrors?.amenities?.[0]}
      >
        <Textarea
          id="listing-amenities"
          name="amenities"
          rows={3}
          defaultValue={listing?.amenities.join("\n") ?? ""}
          placeholder={"Concierge\nPrivate garden\nGym"}
        />
      </FormField>

      <FormField
        label="Image URLs"
        htmlFor="listing-images"
        hint="One hosted image URL per line. You can also upload files below."
        error={state.fieldErrors?.imageUrls?.[0]}
      >
        <Textarea id="listing-images" name="imageUrls" rows={2} placeholder="https://images.unsplash.com/…" />
      </FormField>

      <FormField
        label="Upload photographs"
        htmlFor="listing-files"
        hint="JPG, PNG or WebP, up to 2 MB each. Up to 8 images per listing."
      >
        <Input id="listing-files" name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple />
      </FormField>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-4">
        <Checkbox
          name="submitForReview"
          label="Submit for moderation now"
          defaultChecked={listing ? false : true}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : listing ? "Save changes" : "Create listing"}
        </Button>
      </div>
    </form>
  );
}

export function ListingManager({
  listings,
  neighborhoods,
}: {
  listings: SellerListing[];
  neighborhoods: Option[];
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SellerListing | null>(null);

  const startCreate = () => {
    setEditing(null);
    setOpen(true);
  };
  const startEdit = (listing: SellerListing) => {
    setEditing(listing);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-secondary">
          {listings.length} {listings.length === 1 ? "property" : "properties"} in your portfolio.
        </p>
        <Button onClick={startCreate} size="sm">
          <Plus className="size-4" />
          New listing
        </Button>
      </div>

      <Card>
        {listings.length === 0 ? (
          <EmptyState
            title="No properties listed yet"
            description="Create your first listing to reach verified buyers across Dhaka and Chattogram."
            action={<Button onClick={startCreate} size="sm">Create listing</Button>}
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Property</Th>
                <Th>Price</Th>
                <Th>Status</Th>
                <Th>Engagement</Th>
                <Th>Listed</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {listings.map((listing) => (
                <tr key={listing.id} className="align-top">
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-surface-container">
                        {listing.imageUrl ? (
                          <Image src={listing.imageUrl} alt={listing.title} fill sizes="56px" className="object-cover" />
                        ) : null}
                      </div>
                      <div>
                        <Link href={`/properties/${listing.id}`} className="font-medium hover:text-tertiary">
                          {listing.title}
                        </Link>
                        <p className="text-[0.68rem] text-secondary">
                          {listing.neighborhood ?? "Unassigned"} · {listing.type}
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap text-xs">{formatBDT(listing.price)}</Td>
                  <Td>
                    <StatusBadge status={listing.moderationStatus} />
                    {listing.rejectionReason ? (
                      <p className="mt-1 max-w-48 text-[0.65rem] leading-snug text-red-700">
                        {listing.rejectionReason}
                      </p>
                    ) : null}
                  </Td>
                  <Td className="text-[0.7rem] text-secondary">
                    {listing.viewsCount} views · {listing.inquiries} inquiries · {listing.offers} offers
                  </Td>
                  <Td className="whitespace-nowrap text-[0.7rem] text-secondary">
                    {formatDate(listing.createdAt)}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(listing)}
                        className="grid size-8 place-items-center rounded-full border border-outline-variant text-secondary transition-colors hover:border-primary hover:text-primary"
                        aria-label={`Edit ${listing.title}`}
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      {listing.moderationStatus === "DRAFT" ||
                      listing.moderationStatus === "REJECTED" ||
                      listing.moderationStatus === "CHANGES_REQUESTED" ? (
                        <form action={submitListingAction}>
                          <input type="hidden" name="id" value={listing.id} />
                          <button
                            type="submit"
                            className="grid size-8 place-items-center rounded-full border border-outline-variant text-secondary transition-colors hover:border-primary hover:text-primary"
                            aria-label={`Submit ${listing.title} for review`}
                          >
                            <Send className="size-3.5" />
                          </button>
                        </form>
                      ) : null}
                      <form action={deleteListingAction}>
                        <input type="hidden" name="id" value={listing.id} />
                        <button
                          type="submit"
                          className="grid size-8 place-items-center rounded-full border border-outline-variant text-red-700 transition-colors hover:border-red-700"
                          aria-label={`Delete ${listing.title}`}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </form>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>

      <Modal
        open={open}
        onClose={close}
        title={editing ? "Edit listing" : "List a new property"}
        description="Approved listings are public. Edits to approved listings return to moderation."
        className="max-w-3xl"
      >
        {open ? (
          <ListingForm key={editing?.id ?? "new"} listing={editing} neighborhoods={neighborhoods} onDone={close} />
        ) : null}
      </Modal>
    </div>
  );
}
