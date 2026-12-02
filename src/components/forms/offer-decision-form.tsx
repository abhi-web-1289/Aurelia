"use client";

import { useActionState, useEffect, useRef } from "react";
import { respondToOfferAction } from "@/server/actions/offers";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/form-field";

export function OfferDecisionForm({
  offerId,
  askPrice,
}: {
  offerId: string;
  askPrice: number;
}) {
  const [state, action, pending] = useActionState(respondToOfferAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={action}
      className="space-y-3 border-t border-outline-variant/70 pt-3"
    >
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}
      <input type="hidden" name="offerId" value={offerId} />

      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          label="Counter amount (BDT)"
          htmlFor={`counter-${offerId}`}
          hint="Required only when sending a counter-offer."
          error={state.fieldErrors?.counterAmount?.[0]}
        >
          <Input
            id={`counter-${offerId}`}
            name="counterAmount"
            type="number"
            min="1"
            step="1"
            placeholder={String(Math.round(askPrice))}
          />
        </FormField>
        <FormField label="Note to buyer" htmlFor={`offer-note-${offerId}`} error={state.fieldErrors?.note?.[0]}>
          <Input
            id={`offer-note-${offerId}`}
            name="note"
            placeholder="Optional terms or message"
          />
        </FormField>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="action" value="accept" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Accept offer"}
        </Button>
        <Button
          type="submit"
          name="action"
          value="counter"
          variant="gold"
          size="sm"
          disabled={pending}
        >
          Send counter-offer
        </Button>
        <Button
          type="submit"
          name="action"
          value="reject"
          variant="ghost"
          size="sm"
          disabled={pending}
        >
          Decline
        </Button>
      </div>
    </form>
  );
}
