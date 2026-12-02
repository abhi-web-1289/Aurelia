"use client";

import { useActionState, useState } from "react";
import { Scale, ShieldCheck, XCircle } from "lucide-react";
import { resolveDisputeAction } from "@/server/actions/admin";
import { idleState, type ActionState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Textarea } from "@/components/ui/form-field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export function DisputeResolveForm({
  disputeId,
  disputeLabel,
  status,
}: {
  disputeId: string;
  disputeLabel: string;
  status: string;
}) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const [state, action, pending] = useActionState<ActionState, FormData>(
    async (previous, formData) => {
      const result = await resolveDisputeAction(previous, formData);
      if (result.ok) {
        setOpen(false);
        if (result.message) toast(result.message, "success");
      }
      return result;
    },
    idleState,
  );

  const underReview = status === "UNDER_REVIEW";

  return (
    <>
      <Button
        type="button"
        variant={underReview ? "gold" : "default"}
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Scale className="size-3.5" />
        {underReview ? "Update review" : "Review dispute"}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record dispute decision"
        description={`${disputeLabel}. Every decision is written to the append-only audit log.`}
      >
        <form action={action} className="space-y-4">
          {state.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

          <input type="hidden" name="disputeId" value={disputeId} />

          <FormField
            label="Decision note"
            htmlFor={`dispute-resolution-${disputeId}`}
            hint="Required. This note is saved on the dispute and written to the audit trail."
            error={state.fieldErrors?.resolution?.[0]}
          >
            <Textarea
              id={`dispute-resolution-${disputeId}`}
              name="resolution"
              placeholder="e.g. Both parties agreed to release the token amount; listing reinstated."
            />
          </FormField>

          <div className="flex flex-wrap justify-end gap-2 border-t border-outline-variant pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              name="status"
              value="UNDER_REVIEW"
              variant="gold"
              size="sm"
              disabled={pending}
            >
              <Scale className="size-3.5" />
              {underReview ? "Update review" : "Start review"}
            </Button>
            <Button type="submit" name="status" value="RESOLVED" size="sm" disabled={pending}>
              <ShieldCheck className="size-3.5" />
              Resolve
            </Button>
            <Button
              type="submit"
              name="status"
              value="DISMISSED"
              variant="ghost"
              size="sm"
              disabled={pending}
            >
              <XCircle className="size-3.5" />
              Dismiss
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
