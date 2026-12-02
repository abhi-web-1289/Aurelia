import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FileText } from "lucide-react";
import { OfferForm } from "@/components/forms/offer-form";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/server/auth/dal";
import { withdrawOfferAction } from "@/server/actions/offers";
import { getBuyerListingOptions, getBuyerOffers } from "@/server/queries/buyer";
import {
  OFFER_KIND_LABELS,
  OFFER_STATUS_LABELS,
  statusTone,
} from "@/lib/constants";
import { formatBDT, formatDate, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Offers & Applications" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ listingId?: string }>;

export default async function BuyerOffersPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole("BUYER");
  const params = await searchParams;
  const [offers, listings] = await Promise.all([
    getBuyerOffers(user.id),
    getBuyerListingOptions(),
  ]);

  const initialListingId = listings.some((listing) => listing.value === params.listingId)
    ? params.listingId
    : undefined;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Transaction status
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Offers &amp; applications</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Submit formal purchase offers or lease applications, track seller responses and review
            the full negotiation history.
          </p>
        </div>
        <Button href="#new-offer" variant="gold" size="sm">
          <FileText className="size-3.5" />
          New offer
        </Button>
      </header>

      <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
        <div id="new-offer" className="scroll-mt-24 self-start">
          <Card>
            <CardHeader
              title="Submit an offer"
              description="Amounts are quoted in BDT. The seller can accept, decline or counter."
            />
            <CardBody>
              {listings.length === 0 ? (
                <p className="text-sm text-secondary">
                  No approved residences are available for offers right now.
                </p>
              ) : (
                <OfferForm listings={listings} initialListingId={initialListingId} />
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          {offers.length === 0 ? (
            <Card>
              <EmptyState
                title="No offers or applications yet"
                description="Once you submit an offer it will appear here with its negotiation history."
                action={
                  <Button href="/properties" size="sm">
                    Find a residence
                  </Button>
                }
              />
            </Card>
          ) : (
            offers.map((offer) => {
              const active = ["PENDING", "COUNTERED"].includes(offer.status);
              return (
                <Card key={offer.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant px-5 py-4 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative hidden size-16 shrink-0 overflow-hidden rounded-xl bg-surface-container sm:block">
                        {offer.listing.imageUrl ? (
                          <Image
                            src={offer.listing.imageUrl}
                            alt={offer.listing.title}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        ) : null}
                      </div>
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
                        <p className="text-[0.72rem] text-secondary">{offer.listing.location}</p>
                      </div>
                    </div>
                    <StatusBadge
                      status={offer.status}
                      label={
                        OFFER_STATUS_LABELS[offer.status as keyof typeof OFFER_STATUS_LABELS] ??
                        titleCase(offer.status)
                      }
                    />
                  </div>

                  <CardBody className="space-y-4">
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
                        <p className="mt-1 text-sm">{offer.deposit ? formatBDT(offer.deposit) : "—"}</p>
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
                        <strong className="text-on-surface">
                          {offer.closingTimeline || "—"}
                        </strong>
                      </span>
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
                                  className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.1em] border ${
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

                    <div className="flex flex-wrap gap-2">
                      <Button href={`/properties/${offer.listing.id}`} variant="ghost" size="sm">
                        View residence
                      </Button>
                      {active ? (
                        <form action={withdrawOfferAction}>
                          <input type="hidden" name="offerId" value={offer.id} />
                          <Button type="submit" variant="ghost" size="sm">
                            Withdraw offer
                          </Button>
                        </form>
                      ) : null}
                    </div>
                  </CardBody>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
