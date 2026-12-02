"use client";

import { useActionState } from "react";
import { reviewKycAction } from "@/server/actions/admin";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/form-field";

export function KycReviewForm({ submissionId }: { submissionId: string }) {
  const [state, action, pending] = useActionState(reviewKycAction, idleState);

  return (
    <form action={action} className="space-y-3 border-t border-outline-variant/70 pt-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}
      <input type="hidden" name="submissionId" value={submissionId} />

      <FormField
        label="Reviewer note"
        htmlFor={`kyc-reason-${submissionId}`}
        hint="Required when rejecting. The seller sees this note in their verification history."
        error={state.fieldErrors?.reason?.[0]}
      >
        <Input
          id={`kyc-reason-${submissionId}`}
          name="reason"
          placeholder="e.g. Deed page 2 is unreadable — upload a clearer scan"
        />
      </FormField>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="decision" value="approve" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Approve verification"}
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
