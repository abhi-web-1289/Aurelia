import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PropertyCard } from "@/components/property/property-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/server/auth/dal";
import { getBuyerDashboard } from "@/server/queries/buyer";
import { VIEWING_STATUS_LABELS, VIEWING_TYPE_LABELS } from "@/lib/constants";
import { formatBDT, formatDate, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "Buyer Dashboard" };
export const dynamic = "force-dynamic";

export default async function BuyerDashboardPage() {
  const user = await requireRole("BUYER");
  const data = await getBuyerDashboard(user.id);
  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[26px] bg-primary px-6 py-8 text-surface shadow-float sm:px-9 sm:py-10">
        <span className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
          Buyer &amp; renter executive suite
        </span>
        <h1 className="mt-3 text-3xl leading-tight sm:text-4xl">
          Welcome back, <em className="italic text-tertiary">{firstName}</em>.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/65">
          Your private portfolio is active. You have{" "}
          <strong className="text-white">{data.upcomingViewingCount}</strong> upcoming{" "}
          {data.upcomingViewingCount === 1 ? "tour" : "tours"} and{" "}
          <strong className="text-white">{data.activeOfferCount}</strong> active{" "}
          {data.activeOfferCount === 1 ? "offer" : "offers"} under review.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href="/properties" variant="gold" size="sm">
            Browse residences
            <ArrowRight className="size-3.5" />
          </Button>
          <Link
            href="/buyer/favorites"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-white/80 transition-colors hover:border-white/60 hover:text-white"
          >
            Compare saved homes
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Saved residences"
          value={data.savedCount}
          icon="heart"
          tone="gold"
          hint="Hand-picked properties on your private shortlist."
        />
        <StatCard
          label="Upcoming tours"
          value={data.upcomingViewingCount}
          icon="calendar"
          hint="Pending and confirmed private viewings."
        />
        <StatCard
          label="Active offers"
          value={data.activeOfferCount}
          icon="file"
          hint="Offers awaiting a seller decision."
        />
        <StatCard
          label="Unread messages"
          value={data.unreadMessages}
          icon="message"
          tone={data.unreadMessages > 0 ? "warning" : "neutral"}
          hint="Messages from sellers and advisors."
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader
            title="Upcoming tours"
            description="Your scheduled private viewings and walkthroughs."
            action={
              <Button href="/buyer/viewings" variant="ghost" size="sm">
                View all
              </Button>
            }
          />
          {data.upcomingViewings.length === 0 ? (
            <EmptyState
              title="No tours scheduled"
              description="Book a private tour from any residence page and your advisor will confirm the slot."
              action={
                <Button href="/buyer/viewings" size="sm">
                  Book a tour
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-outline-variant/70">
              {data.upcomingViewings.map((viewing) => (
                <li key={viewing.id} className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/properties/${viewing.listingId}`}
                      className="block truncate text-sm font-semibold hover:text-tertiary"
                    >
                      {viewing.title}
                    </Link>
                    <p className="mt-1 text-[0.72rem] text-secondary">
                      {formatDate(viewing.date)} · {formatTime(viewing.time)} ·{" "}
                      {VIEWING_TYPE_LABELS[viewing.type as keyof typeof VIEWING_TYPE_LABELS] ??
                        viewing.type}
                    </p>
                  </div>
                  <StatusBadge
                    status={viewing.status}
                    label={
                      VIEWING_STATUS_LABELS[viewing.status as keyof typeof VIEWING_STATUS_LABELS] ??
                      viewing.status
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Active applications"
            description="Offers and lease applications currently in play."
            action={
              <Button href="/buyer/offers" variant="ghost" size="sm">
                Manage
              </Button>
            }
          />
          {data.activeOffers.length === 0 ? (
            <EmptyState
              title="No active offers"
              description="Submit an offer from any residence page to begin the negotiation."
              action={
                <Button href="/buyer/offers" size="sm">
                  Make an offer
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-outline-variant/70">
              {data.activeOffers.map((offer) => (
                <li key={offer.id} className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/properties/${offer.listingId}`}
                      className="block truncate text-sm font-semibold hover:text-tertiary"
                    >
                      {offer.title}
                    </Link>
                    <p className="mt-1 text-[0.72rem] text-secondary">
                      Offered {formatBDT(offer.amount)} · {offer.kind.toLowerCase()}
                    </p>
                  </div>
                  <StatusBadge status={offer.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
              Curated for {user.name}
            </p>
            <h2 className="mt-2 text-2xl leading-tight">Recommended residences</h2>
          </div>
          <Button href="/properties" variant="ghost" size="sm">
            View the catalogue
          </Button>
        </div>
        {data.recommended.length === 0 ? (
          <Card className="mt-5">
            <EmptyState
              title="No recommendations yet"
              description="Save a few residences so we can tailor the collection to your taste."
              action={
                <Button href="/properties" size="sm">
                  Explore properties
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="mt-5 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {data.recommended.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} canSave saved={false} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
