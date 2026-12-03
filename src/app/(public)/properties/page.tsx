import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { FilterBar } from "@/components/property/filter-bar";
import { PropertyCard } from "@/components/property/property-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/server/auth/dal";
import {
  getNeighborhoodOptions,
  getPublicListings,
  getSavedListingIds,
  type ListingFilters,
} from "@/server/queries/listings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Properties",
  description:
    "Browse verified luxury apartments, villas and estates for sale and rent across Dhaka and Chattogram.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const raw = await searchParams;
  const filters: ListingFilters = {
    q: first(raw.q),
    purpose: first(raw.purpose),
    type: first(raw.type),
    neighborhood: first(raw.neighborhood),
    beds: first(raw.beds),
    price: first(raw.price),
    sort: first(raw.sort),
    page: first(raw.page),
  };

  const user = await getCurrentUser();
  const [neighborhoods, results, savedIds] = await Promise.all([
    getNeighborhoodOptions(),
    getPublicListings(filters),
    user?.role === "BUYER"
      ? getSavedListingIds(user.id)
      : Promise.resolve<string[]>([]),
  ]);

  return (
    <main>
      <section className="border-b border-outline-variant bg-surface-container-low">
        <div className="mx-auto w-full max-w-[1400px] px-5 py-14 sm:px-8 lg:px-12 lg:py-16">
          <span className="eyebrow">The EstateX portfolio</span>
          <h1 className="mt-4 max-w-3xl text-4xl leading-tight sm:text-5xl">
            Residences across{" "}
            <em className="italic text-tertiary">Dhaka &amp; Chattogram.</em>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-secondary sm:text-base">
            Every home in this collection is inspected and document-verified
            before it reaches the catalogue. Filter by purpose, neighbourhood or
            budget to find your next address.
          </p>

          <div className="mt-8">
            <FilterBar neighborhoods={neighborhoods} defaults={filters} />
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-outline-variant pb-5">
            <div>
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
                {results.total}{" "}
                {results.total === 1 ? "residence" : "residences"} available
              </p>
              <p className="mt-1 text-xs text-secondary">
                Page {results.page} of {results.pages} · Prices quoted in BDT
              </p>
            </div>
            <Button href="/#valuation" variant="ghost" size="sm">
              Talk to an advisor
              <ArrowRight className="size-3.5" />
            </Button>
          </div>

          {results.items.length > 0 ? (
            <>
              <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {results.items.map((listing) => (
                  <PropertyCard
                    key={listing.id}
                    listing={listing}
                    canSave={user?.role === "BUYER"}
                    saved={savedIds.includes(listing.id)}
                  />
                ))}
              </div>
              <Pagination
                page={results.page}
                pages={results.pages}
                basePath="/properties"
                params={{ ...filters }}
              />
            </>
          ) : (
            <EmptyState
              className="mt-8 rounded-[22px] border border-dashed border-outline-variant bg-white/70"
              title="No residences match those filters"
              description="Try widening the price bracket or choosing another neighbourhood. New homes are added after verification."
              action={
                <Button href="/properties" size="sm">
                  Clear filters
                </Button>
              }
            />
          )}
        </div>
      </section>
    </main>
  );
}
