import Link from "next/link";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  pages,
  basePath,
  params,
}: {
  page: number;
  pages: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  if (pages <= 1) return null;

  const buildHref = (target: number) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value && key !== "page") search.set(key, value);
    }
    if (target > 1) search.set("page", String(target));
    const query = search.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  const windowStart = Math.max(1, Math.min(page - 2, pages - 4));
  const windowEnd = Math.min(pages, windowStart + 4);
  const numbers = Array.from({ length: windowEnd - windowStart + 1 }, (_, index) => windowStart + index);

  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <Link
        href={buildHref(Math.max(1, page - 1))}
        aria-disabled={page === 1}
        className={cn(
          "grid size-9 place-items-center rounded-full border border-outline-variant text-sm text-secondary transition-colors hover:border-primary hover:text-primary",
          page === 1 && "pointer-events-none opacity-40",
        )}
      >
        ‹
      </Link>
      {numbers.map((number) => (
        <Link
          key={number}
          href={buildHref(number)}
          className={cn(
            "grid size-9 place-items-center rounded-full border text-sm transition-colors",
            number === page
              ? "border-primary bg-primary text-surface"
              : "border-outline-variant text-secondary hover:border-primary hover:text-primary",
          )}
        >
          {number}
        </Link>
      ))}
      <Link
        href={buildHref(Math.min(pages, page + 1))}
        aria-disabled={page === pages}
        className={cn(
          "grid size-9 place-items-center rounded-full border border-outline-variant text-sm text-secondary transition-colors hover:border-primary hover:text-primary",
          page === pages && "pointer-events-none opacity-40",
        )}
      >
        ›
      </Link>
    </nav>
  );
}
