"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createViewingAction } from "@/server/actions/viewings";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-field";
import { VIEWING_TYPE_LABELS } from "@/lib/constants";

const timeSlots = [
  { value: "11:00", label: "Morning · 11:00 AM" },
  { value: "14:30", label: "Afternoon · 02:30 PM" },
  { value: "16:30", label: "Golden hour · 04:30 PM" },
];

export function ViewingForm({
  listings,
  initialListingId,
}: {
  listings: { value: string; label: string }[];
  initialListingId?: string;
}) {
  const [state, action, pending] = useActionState(createViewingAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);
  const [minDate] = useState(() => {
    const next = new Date();
    next.setDate(next.getDate() + 1);
    return next.toISOString().slice(0, 10);
  });

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}

      <FormField label="Residence" htmlFor="viewing-listing" error={state.fieldErrors?.listingId?.[0]}>
        <Select
          id="viewing-listing"
          name="listingId"
          defaultValue={initialListingId ?? listings[0]?.value}
          required
        >
          {listings.map((listing) => (
            <option key={listing.value} value={listing.value}>
              {listing.label}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Preferred date" htmlFor="viewing-date" error={state.fieldErrors?.date?.[0]}>
        <Input
          id="viewing-date"
          name="date"
          type="date"
          min={minDate}
          defaultValue={minDate}
          required
        />
      </FormField>

      <FormField label="Preferred time" htmlFor="viewing-time" error={state.fieldErrors?.time?.[0]}>
        <Select id="viewing-time" name="time" defaultValue="16:30">
          {timeSlots.map((slot) => (
            <option key={slot.value} value={slot.value}>
              {slot.label}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Tour type" htmlFor="viewing-type" error={state.fieldErrors?.type?.[0]}>
        <Select id="viewing-type" name="type" defaultValue="IN_PERSON">
          <option value="IN_PERSON">{VIEWING_TYPE_LABELS.IN_PERSON}</option>
          <option value="VIRTUAL">{VIEWING_TYPE_LABELS.VIRTUAL}</option>
        </Select>
      </FormField>

      <FormField
        label="Notes"
        htmlFor="viewing-notes"
        hint="Optional. Security passes and concierge parking are arranged on request."
        error={state.fieldErrors?.notes?.[0]}
      >
        <Textarea
          id="viewing-notes"
          name="notes"
          rows={3}
          placeholder="Anything the advisor should know?"
        />
      </FormField>

      <Button type="submit" variant="gold" disabled={pending} className="w-full">
        {pending ? "Requesting…" : "Request private tour"}
      </Button>
    </form>
  );
}
