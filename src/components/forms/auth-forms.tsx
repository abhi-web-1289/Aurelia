"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, UserRound } from "lucide-react";
import {
  loginAction,
  quickLoginAction,
  registerAction,
  resetPasswordAction,
} from "@/server/actions/auth";
import { idleState } from "@/lib/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/form-field";
import { cn } from "@/lib/utils";

type DemoAccount = {
  role: string;
  label: string;
  email: string;
  detail: string;
};

export function LoginForm({
  returnUrl,
  showDemo,
  demoAccounts,
}: {
  returnUrl?: string;
  showDemo: boolean;
  demoAccounts: DemoAccount[];
}) {
  const [state, action, pending] = useActionState(loginAction, idleState);
  const [email, setEmail] = useState("");

  return (
    <div className="space-y-5">
      <form action={action} className="space-y-4">
        {state.message ? <Alert tone="error">{state.message}</Alert> : null}
        <input type="hidden" name="returnUrl" value={returnUrl ?? ""} />

        <FormField
          label="Email address"
          htmlFor="login-email"
          error={state.fieldErrors?.email?.[0]}
        >
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="login-password"
          error={state.fieldErrors?.password?.[0]}
        >
          <Input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            required
          />
        </FormField>

        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Signing in…" : "Sign in"}
          <ArrowRight className="size-4" />
        </Button>
      </form>

      {showDemo ? (
        <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-4">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-secondary">
            Demo accounts · password123
          </p>
          <div className="mt-3 grid gap-2">
            {demoAccounts.map((account) => (
              <form key={account.email} action={quickLoginAction}>
                <input type="hidden" name="email" value={account.email} />
                <button
                  type="submit"
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-outline-variant bg-white px-3 py-2.5 text-left transition-colors hover:border-tertiary"
                  onMouseEnter={() => setEmail(account.email)}
                >
                  <span>
                    <span className="block text-xs font-semibold">
                      {account.label}
                    </span>
                    <span className="block text-[0.62rem] text-secondary">
                      {account.detail}
                    </span>
                  </span>
                  <ArrowRight className="size-3.5 text-tertiary" />
                </button>
              </form>
            ))}
          </div>
        </div>
      ) : null}

      <p className="text-center text-xs text-secondary">
        New to EstateX?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
      <p className="text-center text-[0.68rem] leading-relaxed text-secondary">
        Need a password reset? Contact support and an administrator will issue a
        one-time link.
      </p>
    </div>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, idleState);
  const [role, setRole] = useState<"BUYER" | "SELLER">("BUYER");

  return (
    <form action={action} className="space-y-4">
      {state.message ? <Alert tone="error">{state.message}</Alert> : null}

      <div className="grid grid-cols-2 gap-2">
        {(
          [
            { value: "BUYER", label: "I am buying", icon: UserRound },
            { value: "SELLER", label: "I am selling", icon: Building2 },
          ] as const
        ).map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setRole(option.value)}
            className={cn(
              "flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-colors",
              role === option.value
                ? "border-primary bg-primary text-surface"
                : "border-outline-variant bg-white text-primary hover:border-primary",
            )}
          >
            <option.icon
              className={cn(
                "size-5",
                role === option.value ? "text-tertiary" : "",
              )}
            />
            <span className="text-sm font-semibold">{option.label}</span>
            <span
              className={cn(
                "text-[0.65rem] leading-relaxed",
                role === option.value ? "text-white/65" : "text-secondary",
              )}
            >
              {option.value === "BUYER"
                ? "Save homes, book tours and submit offers."
                : "List properties, verify ownership and manage offers."}
            </span>
          </button>
        ))}
      </div>
      <input type="hidden" name="role" value={role} />

      <FormField
        label="Full name"
        htmlFor="register-name"
        error={state.fieldErrors?.name?.[0]}
      >
        <Input
          id="register-name"
          name="name"
          placeholder="Ayesha Rahman"
          required
        />
      </FormField>

      <FormField
        label="Email address"
        htmlFor="register-email"
        error={state.fieldErrors?.email?.[0]}
      >
        <Input
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Phone"
          htmlFor="register-phone"
          error={state.fieldErrors?.phone?.[0]}
        >
          <Input id="register-phone" name="phone" placeholder="+880 17…" />
        </FormField>
        <FormField
          label="Location"
          htmlFor="register-location"
          error={state.fieldErrors?.location?.[0]}
        >
          <Input
            id="register-location"
            name="location"
            placeholder="Gulshan, Dhaka"
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Password"
          htmlFor="register-password"
          error={state.fieldErrors?.password?.[0]}
        >
          <Input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            required
          />
        </FormField>
        <FormField
          label="Confirm password"
          htmlFor="register-confirm"
          error={state.fieldErrors?.confirmPassword?.[0]}
        >
          <Input
            id="register-confirm"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
          />
        </FormField>
      </div>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Creating account…" : "Create account"}
        <ArrowRight className="size-4" />
      </Button>

      <p className="text-center text-xs text-secondary">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(
    resetPasswordAction,
    idleState,
  );

  return (
    <form action={action} className="space-y-4">
      {state.message ? <Alert tone="error">{state.message}</Alert> : null}
      <input type="hidden" name="token" value={token} />

      <FormField
        label="New password"
        htmlFor="reset-password"
        error={state.fieldErrors?.password?.[0]}
      >
        <Input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          required
        />
      </FormField>
      <FormField
        label="Confirm new password"
        htmlFor="reset-confirm"
        error={state.fieldErrors?.confirmPassword?.[0]}
      >
        <Input
          id="reset-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
        />
      </FormField>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Updating…" : "Set new password"}
      </Button>
    </form>
  );
}
