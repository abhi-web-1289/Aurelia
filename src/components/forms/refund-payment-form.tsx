"use client";

import { useActionState, useState } from "react";
import { RotateCcw } from "lucide-react";
import { refundPaymentAction } from "@/server/actions/admin";
import { idleState, type ActionState } from "@/lib/types";
import { formatBDT } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Textarea } from "@/components/ui/form-field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export function RefundPaymentForm({
  paymentId,
  paymentLabel,
  amount,
  status,
}: {
  paymentId: string;
  paymentLabel: string;
  amount: number;
  status: string;
}) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const [state, action, pending] = useActionState<ActionState, FormData>(
    async (previous, formData) => {
      const result = await refundPaymentAction(previous, formData);
      if (result.ok) {
        setOpen(false);
        if (result.message) toast(result.message, "success");
      }
      return result;
    },
    idleState,
  );

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="text-red-700 hover:border-red-700 hover:bg-red-50 hover:text-red-800"
      >
        <RotateCcw className="size-3.5" />
        Refund
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Refund ${paymentLabel}?`}
        description={`${formatBDT(amount)} · ${status}. The payer is notified and every refund is written to the append-only audit log.`}
      >
        <form action={action} className="space-y-4">
          {state.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

          <input type="hidden" name="paymentId" value={paymentId} />

          <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-3 text-[0.78rem] leading-relaxed text-secondary">
            <p>
              A full refund of <strong className="text-on-surface">{formatBDT(amount)}</strong> will
              be recorded against this payment, a refund record will be created, and the payment
              status will change to <strong className="text-on-surface">Refunded</strong>.
            </p>
          </div>

          <FormField
            label="Refund reason"
            htmlFor={`refund-reason-${paymentId}`}
            hint="Required. Shared with the payer in their notification and saved on the refund record."
            error={state.fieldErrors?.reason?.[0]}
          >
            <Textarea
              id={`refund-reason-${paymentId}`}
              name="reason"
              placeholder="e.g. Featured listing purchased in error; duplicate charge confirmed with the payer."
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
            <Button type="submit" variant="danger" size="sm" disabled={pending}>
              {pending ? "Processing…" : "Process refund"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
