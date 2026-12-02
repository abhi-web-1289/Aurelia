"use client";

import { useActionState, useEffect, useRef } from "react";
import { respondToViewingAction } from "@/server/actions/viewings";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Textarea } from "@/components/ui/form-field";

export function ViewingResponseForm({
  viewingId,
  status,
}: {
  viewingId: string;
  status: string;
}) {
  const [state, action, pending] = useActionState(respondToViewingAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  const actionable = status === "PENDING" || status === "CONFIRMED";
  if (!actionable && !state.message) return null;

  return (
    <form ref={formRef} action={action} className="space-y-2 border-t border-outline-variant/70 pt-3">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}
      <input type="hidden" name="viewingId" value={viewingId} />
      <FormField
        label="Note to buyer"
        htmlFor={`viewing-note-${viewingId}`}
        error={state.fieldErrors?.note?.[0]}
      >
        <Textarea
          id={`viewing-note-${viewingId}`}
          name="note"
          rows={2}
          placeholder="Optional message, e.g. gate access details."
        />
      </FormField>
      <div className="flex flex-wrap gap-2">
        {status === "PENDING" ? (
          <>
            <Button type="submit" name="action" value="confirm" size="sm" disabled={pending}>
              {pending ? "Saving…" : "Confirm"}
            </Button>
            <Button
              type="submit"
              name="action"
              value="decline"
              variant="ghost"
              size="sm"
              disabled={pending}
            >
              Decline
            </Button>
          </>
        ) : (
          <>
            <Button type="submit" name="action" value="complete" size="sm" disabled={pending}>
              {pending ? "Saving…" : "Mark completed"}
            </Button>
            <Button
              type="submit"
              name="action"
              value="cancel"
              variant="ghost"
              size="sm"
              disabled={pending}
            >
              Cancel tour
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
