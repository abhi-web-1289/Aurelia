import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { OfferDecisionForm } from "@/components/forms/offer-decision-form";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/server/auth/dal";
import { getSellerOffers } from "@/server/queries/seller";
import {
  OFFER_KIND_LABELS,
  OFFER_STATUS_LABELS,
  statusTone,
} from "@/lib/constants";
import { formatBDT, formatDate, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Offers & Negotiations" };
export const dynamic = "force-dynamic";

export default async function SellerOffersPage() {
  const user = await requireRole("SELLER");
  const offers = await getSellerOffers(user.id);

  const active = offers.filter((offer) => ["PENDING", "COUNTERED"].includes(offer.status));
  const accepted = offers.filter((offer) => offer.status === "ACCEPTED");
  const closed = offers.filter((offer) =>
    ["REJECTED", "WITHDRAWN", "EXPIRED"].includes(offer.status),
  );
  const activeValue = active.reduce((sum, offer) => sum + offer.amount, 0);
  const acceptedValue = accepted.reduce((sum, offer) => sum + offer.amount, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Negotiation desk
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Offers &amp; negotiations</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Review purchase offers and lease applications, accept or decline terms, and send
            counter-offers with a full audit trail.
          </p>
        </div>
        <Button href="/seller/listings" variant="ghost" size="sm">
          Manage listings
        </Button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active offers"
          value={active.length}
          icon="file"
          tone={active.length > 0 ? "warning" : "neutral"}
          hint={`${formatBDT(activeValue)} in offers awaiting your decision.`}
        />
        <StatCard
          label="Accepted"
          value={accepted.length}
          icon="shield"
          tone="success"
          hint={`${formatBDT(acceptedValue)} accepted across your portfolio.`}
        />
        <StatCard
          label="Closed"
          value={closed.length}
          icon="chart"
          hint="Declined, withdrawn or expired negotiations."
        />
        <StatCard
          label="Total offers"
          value={offers.length}
          icon="building"
          hint="All formal offers received on your listings."
        />
      </section>

      {offers.length === 0 ? (
        <Card>
          <EmptyState
            title="No offers yet"
            description="Formal buyer offers and lease applications will appear here for review."
            action={
              <Button href="/seller/listings" size="sm">
                Review your listings
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {offers.map((offer) => {
            const activeOffer = ["PENDING", "COUNTERED"].includes(offer.status);
            return (
              <Card key={offer.id} className="flex flex-col">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant px-5 py-4 sm:px-6">
                  <div className="min-w-0">
                    <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                      {OFFER_KIND_LABELS[offer.kind as keyof typeof OFFER_KIND_LABELS] ??
                        offer.kind}{" "}
                      · {formatDate(offer.createdAt)}
                    </p>
                    <Link
                      href={`/properties/${offer.listing.id}`}
                      className="mt-1 block truncate text-lg leading-tight hover:text-tertiary"
                    >
                      {offer.listing.title}
                    </Link>
                    <p className="text-[0.72rem] text-secondary">
                      From {offer.buyer.name}
                      {offer.buyer.roleTitle ? ` · ${offer.buyer.roleTitle}` : ""}
                    </p>
                  </div>
                  <StatusBadge
                    status={offer.status}
                    label={
                      OFFER_STATUS_LABELS[offer.status as keyof typeof OFFER_STATUS_LABELS] ??
                      titleCase(offer.status)
                    }
                  />
                </div>

                <CardBody className="flex flex-1 flex-col gap-4">
                  <div className="grid gap-4 rounded-2xl bg-surface-container-low p-4 sm:grid-cols-3">
                    <div>
                      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Offered price
                      </p>
                      <p className="mt-1 font-display text-xl leading-none">
                        {formatBDT(offer.amount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        List price
                      </p>
                      <p className="mt-1 text-sm text-secondary line-through">
                        {formatBDT(offer.listing.price)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Escrow deposit
                      </p>
                      <p className="mt-1 text-sm">
                        {offer.deposit ? formatBDT(offer.deposit) : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-[0.74rem] text-secondary">
                    <span>
                      Inspection:{" "}
                      <strong className="text-on-surface">
                        {offer.contingencyDays ? `${offer.contingencyDays} days` : "—"}
                      </strong>
                    </span>
                    <span>
                      Closing:{" "}
                      <strong className="text-on-surface">{offer.closingTimeline || "—"}</strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.72rem] text-secondary">
                    <a
                      href={`mailto:${offer.buyer.email}`}
                      className="inline-flex items-center gap-1.5 hover:text-primary"
                    >
                      <Mail className="size-3.5" />
                      {offer.buyer.email}
                    </a>
                    {offer.buyer.phone ? (
                      <a
                        href={`tel:${offer.buyer.phone}`}
                        className="inline-flex items-center gap-1.5 hover:text-primary"
                      >
                        <Phone className="size-3.5" />
                        {offer.buyer.phone}
                      </a>
                    ) : null}
                  </div>

                  {offer.notes ? (
                    <p className="rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-[0.78rem] leading-relaxed text-secondary">
                      {offer.notes}
                    </p>
                  ) : null}

                  {offer.events.length > 0 ? (
                    <div>
                      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Negotiation history
                      </p>
                      <ol className="mt-2 space-y-2">
                        {offer.events.map((event) => (
                          <li
                            key={event.id}
                            className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/60 pb-2 text-[0.74rem] last:border-0 last:pb-0"
                          >
                            <span>
                              <span
                                className={`mr-2 inline-block rounded-full border px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.1em] ${
                                  statusTone(event.type) === "success"
                                    ? "border-success/20 bg-success-bg text-success"
                                    : statusTone(event.type) === "danger"
                                      ? "border-red-200 bg-red-50 text-red-700"
                                      : "border-outline-variant bg-surface-container text-secondary"
                                }`}
                              >
                                {titleCase(event.type)}
                              </span>
                              {event.amount ? formatBDT(event.amount) : ""}
                              {event.note ? ` · ${event.note}` : ""}
                            </span>
                            <span className="text-[0.65rem] text-secondary">
                              {formatDate(event.createdAt)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ) : null}

                  {activeOffer ? (
                    <OfferDecisionForm offerId={offer.id} askPrice={offer.amount} />
                  ) : (
                    <p className="border-t border-outline-variant/70 pt-3 text-[0.72rem] text-secondary">
                      This negotiation is closed. No further action is required.
                    </p>
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
