"use client";

import { useActionState, useState } from "react";
import { LogOut } from "lucide-react";
import { invalidateUserSessionsAction } from "@/server/actions/admin";
import { idleState, type ActionState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export function InvalidateSessionsForm({
  userId,
  userName,
  sessions,
  sessionVersion,
  isSelf,
}: {
  userId: string;
  userName: string;
  sessions: number;
  sessionVersion: number;
  isSelf: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const [state, action, pending] = useActionState<ActionState, FormData>(
    async (_previous, formData) => {
      await invalidateUserSessionsAction(formData);
      setOpen(false);
      toast(`All sessions for ${userName} were revoked.`, "success");
      return { ok: true, message: "Sessions invalidated." };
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
        <LogOut className="size-3.5" />
        Revoke sessions
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Invalidate all sessions for ${userName}?`}
        description="This signs the account out everywhere immediately. The user must sign in again with their current password."
      >
        <form action={action} className="space-y-4">
          {state.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

          <input type="hidden" name="userId" value={userId} />

          <div className="grid gap-2 rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-3 text-[0.78rem] leading-relaxed text-secondary sm:grid-cols-2">
            <p>
              <strong className="text-on-surface">{sessions}</strong> active session
              {sessions === 1 ? "" : "s"} on record.
            </p>
            <p>
              Session version <span className="font-mono">{sessionVersion}</span> →{" "}
              <span className="font-mono">{sessionVersion + 1}</span>
            </p>
          </div>

          <p className="text-[0.78rem] leading-relaxed text-secondary">
            Every session row is deleted and the session version is incremented, so any copied
            token stops working. This action is written to the append-only audit log.
          </p>

          {sessions === 0 ? (
            <Alert tone="info">
              No active session rows remain, but the version bump will still invalidate any stale
              token.
            </Alert>
          ) : null}

          {isSelf ? (
            <Alert tone="error">
              This is your own account. Revoking sessions will sign you out of the admin console
              immediately.
            </Alert>
          ) : null}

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
              {pending ? "Revoking…" : "Revoke all sessions"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
