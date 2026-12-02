"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="max-w-md text-center">
        <p className="eyebrow">Something went wrong</p>
        <h1 className="mt-5 text-4xl sm:text-5xl">The page could not be loaded.</h1>
        <p className="mt-4 text-sm leading-relaxed text-secondary">
          {error.digest
            ? `Reference: ${error.digest}`
            : "An unexpected error occurred. Try again."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 text-[0.72rem] uppercase tracking-[0.16em] text-surface transition-colors hover:bg-tertiary"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
