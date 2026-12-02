"use client";

import { useActionState, useRef } from "react";
import { Send } from "lucide-react";
import { sendBroadcastAction } from "@/server/actions/admin";
import { idleState, type ActionState } from "@/lib/types";
import { BROADCAST_AUDIENCE_LABELS } from "@/lib/constants";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";

const AUDIENCES = Object.entries(BROADCAST_AUDIENCE_LABELS) as [
  keyof typeof BROADCAST_AUDIENCE_LABELS,
  string,
][];

export function BroadcastForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();
  const [state, action, pending] = useActionState<ActionState, FormData>(
    async (previous, formData) => {
      const result = await sendBroadcastAction(previous, formData);
      if (result.ok) {
        formRef.current?.reset();
        if (result.message) toast(result.message, "success");
      }
      return result;
    },
    idleState,
  );

  return (
    <form ref={formRef} action={action} className="space-y-4">
      {state.message ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}

      <FormField
        label="Subject"
        htmlFor="broadcast-subject"
        error={state.fieldErrors?.subject?.[0]}
      >
        <Input
          id="broadcast-subject"
          name="subject"
          placeholder="e.g. New verified listings in Gulshan this week"
          required
        />
      </FormField>

      <FormField
        label="Message"
        htmlFor="broadcast-body"
        hint="Sent as an in-app notification. No email is delivered."
        error={state.fieldErrors?.body?.[0]}
      >
        <Textarea
          id="broadcast-body"
          name="body"
          rows={6}
          placeholder="Write the update recipients will see in their notification bell."
          required
        />
      </FormField>

      <FormField
        label="Audience"
        htmlFor="broadcast-audience"
        hint="Only active accounts are notified, up to 500 recipients per send."
        error={state.fieldErrors?.audience?.[0]}
      >
        <Select id="broadcast-audience" name="audience" defaultValue="ALL">
          {AUDIENCES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </FormField>

      <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-[0.72rem] leading-relaxed text-secondary">
        The broadcast is delivered immediately to the selected audience&apos;s in-app
        notifications. The send is recorded in the audit trail with the recipient count.
      </div>

      <div className="flex justify-end border-t border-outline-variant pt-4">
        <Button type="submit" disabled={pending}>
          <Send className="size-3.5" />
          {pending ? "Sending…" : "Send broadcast"}
        </Button>
      </div>
    </form>
  );
}
