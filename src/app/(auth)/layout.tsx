import type { ReactNode } from "react";
import Link from "next/link";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_10%_20%,#fdfbf7_0%,#faf8f5_60%,#f0ece6_100%)] px-4 py-10">
      <div className="relative w-full max-w-[520px] overflow-hidden rounded-3xl border border-outline-variant bg-white px-6 py-9 shadow-float sm:px-10 sm:py-11">
        <div
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-tertiary via-[#d4af37] to-tertiary"
          aria-hidden
        />
        <Link
          href="/"
          className="flex items-center justify-center gap-3 font-display text-2xl tracking-tight"
        >
          <span
            className="inline-block size-2 rotate-45 bg-tertiary"
            aria-hidden
          />
          EstateX
        </Link>
        <p className="mt-2 text-center text-[0.7rem] uppercase tracking-[0.18em] text-secondary">
          Private client &amp; partner portal
        </p>
        <div className="mt-8">{children}</div>
        <p className="mt-8 border-t border-dashed border-outline-variant pt-5 text-center text-[0.72rem] text-secondary">
          <Link
            href="/"
            className="underline underline-offset-4 hover:text-primary"
          >
            ← Return to the public showcase
          </Link>
        </p>
      </div>
    </main>
  );
}
