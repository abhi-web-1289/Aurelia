import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return (
    <div className="space-y-6">
      <header className="text-center">
        <span className="eyebrow justify-center">One-time link</span>
        <h1 className="mt-3 text-3xl leading-tight">Set a new password</h1>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          Choose a new password for your account. This link can only be used once and may
          expire.
        </p>
      </header>

      <ResetPasswordForm token={token} />

      <p className="text-center text-xs text-secondary">
        <Link
          href="/login"
          className="font-semibold text-primary underline underline-offset-4"
        >
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
