"use client";

import { useActionState } from "react";
import { submitValuationAction } from "@/server/actions/public";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-field";
import { LISTING_TYPES } from "@/lib/constants";

export function ValuationForm() {
  const [state, action, pending] = useActionState(
    submitValuationAction,
    idleState,
  );

  return (
    <form action={action} className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Full name"
          htmlFor="valuation-name"
          error={state.fieldErrors?.name?.[0]}
        >
          <Input
            id="valuation-name"
            name="name"
            placeholder="Ayesha Rahman"
            required
          />
        </FormField>
        <FormField
          label="Email"
          htmlFor="valuation-email"
          error={state.fieldErrors?.email?.[0]}
        >
          <Input
            id="valuation-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            required
          />
        </FormField>
        <FormField
          label="Phone"
          htmlFor="valuation-phone"
          error={state.fieldErrors?.phone?.[0]}
        >
          <Input id="valuation-phone" name="phone" placeholder="+880 17…" />
        </FormField>
        <FormField
          label="Property type"
          htmlFor="valuation-type"
          error={state.fieldErrors?.propertyType?.[0]}
        >
          <Select id="valuation-type" name="propertyType" defaultValue="">
            <option value="" disabled>
              Select type
            </option>
            {LISTING_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <FormField
        label="Location"
        htmlFor="valuation-location"
        error={state.fieldErrors?.location?.[0]}
      >
        <Input
          id="valuation-location"
          name="location"
          placeholder="Gulshan 2, Dhaka"
          required
        />
      </FormField>

      <FormField
        label="Estimated value (BDT)"
        htmlFor="valuation-value"
        hint="Optional. An advisor will confirm a market valuation."
        error={state.fieldErrors?.estimatedValue?.[0]}
      >
        <Input
          id="valuation-value"
          name="estimatedValue"
          type="number"
          min="0"
          placeholder="42500000"
        />
      </FormField>

      <FormField
        label="Notes"
        htmlFor="valuation-notes"
        error={state.fieldErrors?.notes?.[0]}
      >
        <Textarea
          id="valuation-notes"
          name="notes"
          rows={3}
          placeholder="Tell us about the property."
        />
      </FormField>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Sending…" : "Request valuation"}
      </Button>
      <p className="text-[0.68rem] leading-relaxed text-secondary">
        By submitting you agree to be contacted by an EstateX advisor. No spam,
        ever.
      </p>
    </form>
  );
}
