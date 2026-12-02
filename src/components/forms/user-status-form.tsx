"use client";

import { useActionState, useState } from "react";
import { Ban, RotateCcw } from "lucide-react";
import { setUserStatusAction } from "@/server/actions/admin";
import { idleState, type ActionState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/form-field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export function UserStatusForm({
  userId,
  userName,
  status,
  canManage,
  isSelf,
}: {
  userId: string;
  userName: string;
  status: string;
  canManage: boolean;
  isSelf: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const [state, action, pending] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await setUserStatusAction(previous, formData);
      if (result.ok) {
        setOpen(false);
        if (result.message) toast(result.message, "success");
      }
      return result;
    },
    idleState,
  );

  const suspending = status === "ACTIVE";

  if (!canManage || isSelf) return null;

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className={
          suspending
            ? "text-red-700 hover:border-red-700 hover:bg-red-50 hover:text-red-800"
            : undefined
        }
      >
        {suspending ? <Ban className="size-3.5" /> : <RotateCcw className="size-3.5" />}
        {suspending ? "Suspend" : "Lift suspension"}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={suspending ? `Suspend ${userName}?` : `Lift suspension for ${userName}?`}
        description={
          suspending
            ? "All active sessions will be revoked immediately and the account holder will be notified. This decision is recorded in the audit log."
            : "The account will be reinstated and the user can sign in again. This decision is recorded in the audit log."
        }
      >
        <form action={action} className="space-y-4">
          {state.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="status" value={suspending ? "SUSPENDED" : "ACTIVE"} />
          {suspending ? (
            <FormField
              label="Suspension reason"
              htmlFor={`user-status-reason-${userId}`}
              hint="Shared with the account holder in their notification and written to the audit log."
              error={state.fieldErrors?.reason?.[0]}
            >
              <Input
                id={`user-status-reason-${userId}`}
                name="reason"
                placeholder="e.g. Repeated off-platform payment solicitation"
              />
            </FormField>
          ) : (
            <input type="hidden" name="reason" value="Reinstated after administrative review" />
          )}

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
              variant={suspending ? "danger" : "default"}
              size="sm"
              disabled={pending}
            >
              {pending ? "Saving…" : suspending ? "Suspend account" : "Reinstate account"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
