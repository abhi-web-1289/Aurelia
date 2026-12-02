"use client";

import { useActionState, useState } from "react";
import { createOfferAction } from "@/server/actions/offers";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-field";
import { OFFER_KIND_LABELS } from "@/lib/constants";
import { formatBDT } from "@/lib/format";

type ListingOption = {
  value: string;
  label: string;
  price: number;
  purpose: string;
};

export function OfferForm({
  listings,
  initialListingId,
}: {
  listings: ListingOption[];
  initialListingId?: string;
}) {
  const [state, action, pending] = useActionState(createOfferAction, idleState);
  const initial = listings.find((entry) => entry.value === initialListingId) ?? listings[0];
  const [listingId, setListingId] = useState(initial?.value ?? "");
  const [amount, setAmount] = useState(initial ? String(Math.round(initial.price)) : "");
  const [deposit, setDeposit] = useState(
    initial ? String(Math.round(initial.price * 0.1)) : "",
  );

  function handleListingChange(value: string) {
    setListingId(value);
    const listing = listings.find((entry) => entry.value === value);
    if (!listing) return;
    setAmount(String(Math.round(listing.price)));
    setDeposit(String(Math.round(listing.price * 0.1)));
  }

  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}

      <FormField label="Residence" htmlFor="offer-listing" error={state.fieldErrors?.listingId?.[0]}>
        <Select
          id="offer-listing"
          name="listingId"
          value={listingId}
          onChange={(event) => handleListingChange(event.target.value)}
          required
        >
          {listings.map((listing) => (
            <option key={listing.value} value={listing.value}>
              {listing.label} — {formatBDT(listing.price)}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Application type" htmlFor="offer-kind" error={state.fieldErrors?.kind?.[0]}>
        <Select id="offer-kind" name="kind" defaultValue="PURCHASE">
          <option value="PURCHASE">{OFFER_KIND_LABELS.PURCHASE}</option>
          <option value="LEASE">{OFFER_KIND_LABELS.LEASE}</option>
        </Select>
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Offer amount (BDT)" htmlFor="offer-amount" error={state.fieldErrors?.amount?.[0]}>
          <Input
            id="offer-amount"
            name="amount"
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
        </FormField>
        <FormField
          label="Escrow deposit (BDT)"
          htmlFor="offer-deposit"
          error={state.fieldErrors?.deposit?.[0]}
        >
          <Input
            id="offer-deposit"
            name="deposit"
            type="number"
            min="0"
            step="1"
            value={deposit}
            onChange={(event) => setDeposit(event.target.value)}
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Inspection period"
          htmlFor="offer-contingency"
          error={state.fieldErrors?.contingencyDays?.[0]}
        >
          <Select id="offer-contingency" name="contingencyDays" defaultValue="14">
            <option value="10">10 days expedited</option>
            <option value="14">14 days standard</option>
            <option value="21">21 days thorough</option>
          </Select>
        </FormField>
        <FormField
          label="Closing timeline"
          htmlFor="offer-closing"
          error={state.fieldErrors?.closingTimeline?.[0]}
        >
          <Input id="offer-closing" name="closingTimeline" placeholder="e.g. 30 days from acceptance" />
        </FormField>
      </div>

      <FormField
        label="Special terms & proof of funds"
        htmlFor="offer-notes"
        error={state.fieldErrors?.notes?.[0]}
      >
        <Textarea
          id="offer-notes"
          name="notes"
          rows={3}
          placeholder="e.g. Proof of funds verified, cash closing, furnishings included."
        />
      </FormField>

      <Button type="submit" variant="gold" disabled={pending} className="w-full">
        {pending ? "Submitting…" : "Submit formal offer"}
      </Button>
    </form>
  );
}
