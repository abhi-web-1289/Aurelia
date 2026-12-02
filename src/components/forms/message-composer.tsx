"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendMessageAction } from "@/server/actions/messages";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-field";

export function MessageComposer({ conversationId }: { conversationId: string }) {
  const [state, action, pending] = useActionState(sendMessageAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="border-t border-outline-variant p-3 sm:p-4">
      <input type="hidden" name="conversationId" value={conversationId} />
      {state.message && !state.ok ? (
        <Alert tone="error" className="mb-2">
          {state.message}
        </Alert>
      ) : null}
      <div className="flex items-center gap-2">
        <Input
          name="body"
          placeholder="Write a confidential message…"
          autoComplete="off"
          aria-label="Message"
          required
        />
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Sending…" : "Send"}
        </Button>
      </div>
    </form>
  );
}
