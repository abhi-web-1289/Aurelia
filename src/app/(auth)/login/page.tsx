import type { Metadata } from "next";
import { Alert } from "@/components/ui/alert";
import { LoginForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to the EstateX buyer, seller or admin portal.",
};

const demoAccounts = [
  {
    role: "BUYER",
    label: "Buyer / Renter",
    email: "buyer@estatex.test",
    detail: "Ayesha Rahman · saved homes, tours & offers",
  },
  {
    role: "SELLER",
    label: "Seller / Owner",
    email: "seller@estatex.test",
    detail: "Rafiq Chowdhury · listings, inquiries & KYC",
  },
  {
    role: "ADMIN",
    label: "Admin Operations",
    email: "admin@estatex.test",
    detail: "Nusrat Jahan · moderation, KYC & finance",
  },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ returnUrl?: string; reset?: string }>;
}) {
  const params = await searchParams;
  const returnUrl =
    typeof params.returnUrl === "string" ? params.returnUrl : undefined;
  const showDemo =
    process.env.NODE_ENV !== "production" &&
    process.env.ENABLE_DEV_QUICK_LOGIN === "true";

  return (
    <div className="space-y-6">
      <header className="text-center">
        <span className="eyebrow justify-center">Access portal</span>
        <h1 className="mt-3 text-3xl leading-tight">Welcome back</h1>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          Sign in to manage your property search, listings and negotiations.
        </p>
      </header>

      {params.reset === "1" ? (
        <Alert tone="success">
          Your password has been updated. Sign in with your new password.
        </Alert>
      ) : null}

      <LoginForm
        returnUrl={returnUrl}
        showDemo={showDemo}
        demoAccounts={demoAccounts}
      />
    </div>
  );
}
