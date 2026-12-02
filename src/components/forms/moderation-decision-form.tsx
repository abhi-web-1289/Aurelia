"use client";

import { useActionState } from "react";
import { moderateListingAction } from "@/server/actions/admin";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/form-field";

export function ModerationDecisionForm({ listingId }: { listingId: string }) {
  const [state, action, pending] = useActionState(moderateListingAction, idleState);

  return (
    <form action={action} className="space-y-3 border-t border-outline-variant/70 pt-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}
      <input type="hidden" name="listingId" value={listingId} />

      <FormField
        label="Decision note"
        htmlFor={`moderation-reason-${listingId}`}
        hint="Required when requesting changes or rejecting. The seller sees this note."
        error={state.fieldErrors?.reason?.[0]}
      >
        <Input
          id={`moderation-reason-${listingId}`}
          name="reason"
          placeholder="e.g. Confirm the deed matches the listed owner"
        />
      </FormField>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="decision" value="approve" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Approve"}
        </Button>
        <Button
          type="submit"
          name="decision"
          value="changes"
          variant="gold"
          size="sm"
          disabled={pending}
        >
          Request changes
        </Button>
        <Button
          type="submit"
          name="decision"
          value="reject"
          variant="ghost"
          size="sm"
          disabled={pending}
        >
          Reject
        </Button>
      </div>
    </form>
  );
}
