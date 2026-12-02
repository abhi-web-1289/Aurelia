"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { subscribeNewsletterAction } from "@/server/actions/public";
import { idleState } from "@/lib/types";
import { Input } from "@/components/ui/form-field";

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletterAction, idleState);

  return (
    <form action={action} className="w-full max-w-md">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          name="email"
          type="email"
          placeholder="Your email address"
          required
          aria-label="Email address"
          className="border-white/20 bg-white/10 text-white placeholder:text-white/40 focus:border-tertiary"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-tertiary px-5 py-2.5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-tertiary-hover disabled:opacity-50"
        >
          {pending ? "Joining…" : "Subscribe"}
          <ArrowRight className="size-4" />
        </button>
      </div>
      {state.message ? (
        <p className={`mt-2 text-[0.7rem] ${state.ok ? "text-green-300" : "text-red-300"}`}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
