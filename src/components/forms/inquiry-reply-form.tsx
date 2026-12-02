"use client";

import { useActionState, useEffect, useRef } from "react";
import { replyInquiryAction } from "@/server/actions/inquiries";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Textarea } from "@/components/ui/form-field";

export function InquiryReplyForm({ inquiryId }: { inquiryId: string }) {
  const [state, action, pending] = useActionState(replyInquiryAction, idleState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="mt-3 space-y-2">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <FormField
        label="Reply to buyer"
        htmlFor={`inquiry-reply-${inquiryId}`}
        error={state.fieldErrors?.body?.[0]}
      >
        <Textarea
          id={`inquiry-reply-${inquiryId}`}
          name="body"
          rows={2}
          placeholder="Share availability, answer questions or invite a private tour…"
          required
        />
      </FormField>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Sending…" : "Send reply"}
      </Button>
    </form>
  );
}
