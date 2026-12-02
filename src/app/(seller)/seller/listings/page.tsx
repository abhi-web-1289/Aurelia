import type { Metadata } from "next";
import { ListingManager } from "@/components/forms/listing-manager";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/auth/dal";
import { getNeighborhoodOptions, getSellerListings } from "@/server/queries/listings";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = { title: "My Properties" };
export const dynamic = "force-dynamic";

export default async function SellerListingsPage() {
  const user = await requireRole("SELLER");
  const [listings, neighborhoods] = await Promise.all([
    getSellerListings(user.id),
    getNeighborhoodOptions(),
  ]);

  const approved = listings.filter((listing) => listing.moderationStatus === "APPROVED").length;
  const pending = listings.filter((listing) =>
    ["PENDING", "CHANGES_REQUESTED"].includes(listing.moderationStatus),
  ).length;
  const drafts = listings.filter((listing) => listing.moderationStatus === "DRAFT").length;
  const totalViews = listings.reduce((sum, listing) => sum + listing.viewsCount, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Portfolio management
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">My properties</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Create, edit and submit residences for moderation. Approved listings appear on the
            public marketplace; edits to approved listings return to review.
          </p>
        </div>
        <Button href="/properties" variant="ghost" size="sm">
          View public catalogue
        </Button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Live listings"
          value={approved}
          icon="building"
          tone="gold"
          hint={`${listings.length} total in your portfolio.`}
        />
        <StatCard
          label="Awaiting moderation"
          value={pending}
          icon="shield"
          tone={pending > 0 ? "warning" : "neutral"}
          hint="Pending review or changes requested by the moderation team."
        />
        <StatCard
          label="Drafts"
          value={drafts}
          icon="file"
          hint="Unpublished drafts only visible to you."
        />
        <StatCard
          label="Total impressions"
          value={formatNumber(totalViews)}
          icon="chart"
          hint="Verified views across all of your listings."
        />
      </section>

      <ListingManager listings={listings} neighborhoods={neighborhoods} />
    </div>
  );
}
