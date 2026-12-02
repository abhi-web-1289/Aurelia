"use client";

import { useActionState, useState } from "react";
import { Search, ShieldCheck, XCircle } from "lucide-react";
import { resolveReportAction } from "@/server/actions/admin";
import { idleState, type ActionState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Textarea } from "@/components/ui/form-field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export function ReportResolveForm({
  reportId,
  reportLabel,
  status,
}: {
  reportId: string;
  reportLabel: string;
  status: string;
}) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const [state, action, pending] = useActionState<ActionState, FormData>(
    async (previous, formData) => {
      const result = await resolveReportAction(previous, formData);
      if (result.ok) {
        setOpen(false);
        if (result.message) toast(result.message, "success");
      }
      return result;
    },
    idleState,
  );

  const investigating = status === "UNDER_INVESTIGATION";

  return (
    <>
      <Button
        type="button"
        variant={investigating ? "gold" : "default"}
        size="sm"
        onClick={() => setOpen(true)}
      >
        <ShieldCheck className="size-3.5" />
        {investigating ? "Update investigation" : "Review report"}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Triage trust & safety report"
        description={`${reportLabel}. Every decision is written to the append-only audit log.`}
      >
        <form action={action} className="space-y-4">
          {state.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

          <input type="hidden" name="reportId" value={reportId} />

          <FormField
            label="Decision note"
            htmlFor={`report-resolution-${reportId}`}
            hint="Required. This note is saved on the report and written to the audit trail."
            error={state.fieldErrors?.resolution?.[0]}
          >
            <Textarea
              id={`report-resolution-${reportId}`}
              name="resolution"
              placeholder="e.g. Ownership documents verified with the seller; listing restored."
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
              value="UNDER_INVESTIGATION"
              variant="gold"
              size="sm"
              disabled={pending}
            >
              <Search className="size-3.5" />
              {investigating ? "Update note" : "Start investigation"}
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
