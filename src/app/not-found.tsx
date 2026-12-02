import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="max-w-md text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-5 text-4xl sm:text-5xl">This address is off the market.</h1>
        <p className="mt-4 text-sm leading-relaxed text-secondary">
          The page you are looking for does not exist or has moved.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 text-[0.72rem] uppercase tracking-[0.16em] text-surface transition-colors hover:bg-tertiary"
        >
          Return home
        </Link>
      </div>
    </main>
  );
}
