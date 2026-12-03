import type { Metadata } from "next";
import { RegisterForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Create a buyer or seller account to save homes, book tours and list properties with EstateX.",
};

export default function RegisterPage() {
  return (
    <div className="space-y-6">
      <header className="text-center">
        <span className="eyebrow justify-center">Join EstateX</span>
        <h1 className="mt-3 text-3xl leading-tight">Create your account</h1>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          Buyers save homes and book tours. Sellers list properties and manage
          offers.
        </p>
      </header>

      <RegisterForm />
    </div>
  );
}
