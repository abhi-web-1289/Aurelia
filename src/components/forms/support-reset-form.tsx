"use client";

import { useActionState, useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { issueResetLinkAction } from "@/server/actions/admin";
import { idleState, type ActionState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export function SupportResetForm({
  userId,
  userName,
  status,
}: {
  userId: string;
  userName: string;
  status: string;
}) {
  const [open, setOpen] = useState(false);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const [state, action, pending] = useActionState(
    async (previous: ActionState, formData: FormData) => {
      const result = await issueResetLinkAction(previous, formData);
      if (result.ok) {
        setGeneratedUrl(result.data?.resetUrl ?? null);
        setCopied(false);
        if (result.message) toast(result.message, "success");
      }
      return result;
    },
    idleState,
  );

  const openModal = () => {
    setGeneratedUrl(null);
    setCopied(false);
    setOpen(true);
  };

  const copyLink = async () => {
    if (!generatedUrl) return;
    try {
      await navigator.clipboard.writeText(generatedUrl);
      setCopied(true);
      toast("Reset link copied to clipboard.", "success");
    } catch {
      toast("Could not copy automatically. Select the link and copy it manually.", "error");
    }
  };

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={openModal}>
        <KeyRound className="size-3.5" />
        Reset link
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Issue a one-time reset link for ${userName}`}
        description="Generate a single-use password reset URL and share it through a verified support channel. The link expires after 24 hours."
      >
        {generatedUrl ? (
          <div className="space-y-4">
            <Alert tone="success">
              One-time reset link generated. It expires in 24 hours and can be used only once.
            </Alert>

            <div className="space-y-2">
              <label
                htmlFor={`support-reset-url-${userId}`}
                className="block text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-secondary"
              >
                Reset URL
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id={`support-reset-url-${userId}`}
                  readOnly
                  value={generatedUrl}
                  onFocus={(event) => event.currentTarget.select()}
                  className="font-mono text-[0.72rem]"
                />
                <Button type="button" variant="gold" size="sm" onClick={copyLink}>
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied ? "Copied" : "Copy link"}
                </Button>
              </div>
            </div>

            <p className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-[0.72rem] leading-relaxed text-secondary">
              Share this URL only with <strong className="text-on-surface">{userName}</strong>.
              Anyone with the link can set the account password once, and issuing the link is
              recorded in the audit trail. The raw token is never stored.
            </p>

            <div className="flex flex-wrap justify-end gap-2 border-t border-outline-variant pt-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setGeneratedUrl(null);
                  setCopied(false);
                }}
              >
                Generate another
              </Button>
              <Button type="button" size="sm" onClick={() => setOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form action={action} className="space-y-4">
            {state.message && !state.ok ? <Alert tone="error">{state.message}</Alert> : null}

            <input type="hidden" name="userId" value={userId} />

            <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-3 text-[0.78rem] leading-relaxed text-secondary">
              <p>
                A new password reset URL will be created for{" "}
                <strong className="text-on-surface">{userName}</strong>. It is valid for 24 hours
                and is marked as used as soon as the password is changed.
              </p>
              <p className="mt-1.5">
                No email is sent — copy the link from this dialog and share it securely.
              </p>
            </div>

            {status === "SUSPENDED" ? (
              <Alert tone="info">
                This account is suspended. A reset link can still be generated, but sign-in remains
                blocked until the account is reinstated.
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
              <Button type="submit" size="sm" disabled={pending}>
                {pending ? "Generating…" : "Generate reset link"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
