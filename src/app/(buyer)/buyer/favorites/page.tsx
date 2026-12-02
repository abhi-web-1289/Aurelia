import type { Metadata } from "next";
import { PropertyCard } from "@/components/property/property-card";
import { CompareMatrix } from "@/components/property/compare-matrix";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/server/auth/dal";
import { getSavedListings } from "@/server/queries/listings";

export const metadata: Metadata = { title: "Favorites & Compare" };
export const dynamic = "force-dynamic";

export default async function BuyerFavoritesPage() {
  const user = await requireRole("BUYER");
  const saved = await getSavedListings(user.id);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Your private shortlist
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Favorites &amp; comparison</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Keep your shortlisted residences in one place, then line up to four homes side by
            side to compare price, space and specifications.
          </p>
        </div>
        <Button href="/properties" variant="ghost" size="sm">
          Browse catalogue
        </Button>
      </header>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl leading-tight">
            Saved residences{" "}
            <span className="text-sm font-normal text-secondary">({saved.length})</span>
          </h2>
        </div>

        {saved.length === 0 ? (
          <Card>
            <EmptyState
              title="No saved residences yet"
              description="Browse the collection and tap the heart icon on any residence to add it to your private shortlist."
              action={
                <Button href="/properties" size="sm">
                  Explore the portfolio
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {saved.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} saved canSave />
            ))}
          </div>
        )}
      </section>

      <Card>
        <CardHeader
          title="Comparison matrix"
          description="Selection is stored in this browser. Add residences with the compare icon on any property card."
        />
        <CardBody>
          <CompareMatrix />
        </CardBody>
      </Card>
    </div>
  );
}
