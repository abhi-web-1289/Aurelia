import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plus, ShieldCheck } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TableWrap, Td, Th } from "@/components/ui/table";
import { requireRole } from "@/server/auth/dal";
import { getSellerDashboard } from "@/server/queries/seller";
import { KYC_STATUS_LABELS, OFFER_STATUS_LABELS } from "@/lib/constants";
import { formatBDT, formatDate, formatNumber, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Seller Dashboard" };
export const dynamic = "force-dynamic";

export default async function SellerDashboardPage() {
  const user = await requireRole("SELLER");
  const data = await getSellerDashboard(user.id);
  const firstName = user.name.split(" ")[0];
  const kycStatus = data.kyc?.status ?? "NOT_SUBMITTED";
  const kycLabel =
    KYC_STATUS_LABELS[kycStatus as keyof typeof KYC_STATUS_LABELS] ?? kycStatus;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[26px] bg-primary px-6 py-8 text-surface shadow-float sm:px-9 sm:py-10">
        <span className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
          Owner &amp; landowner console
        </span>
        <h1 className="mt-3 text-3xl leading-tight sm:text-4xl">
          Welcome back, <em className="italic text-tertiary">{firstName}</em>.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/65">
          Your portfolio has{" "}
          <strong className="text-white">{data.approved}</strong> approved{" "}
          {data.approved === 1 ? "residence" : "residences"} and{" "}
          <strong className="text-white">{formatNumber(data.totalViews)}</strong> verified
          impressions. You have{" "}
          <strong className="text-white">{data.offerCount}</strong> active{" "}
          {data.offerCount === 1 ? "offer" : "offers"} worth{" "}
          <strong className="text-white">{formatBDT(data.activeOfferValue)}</strong>.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href="/seller/listings" variant="gold" size="sm">
            <Plus className="size-3.5" />
            Add new property
          </Button>
          <Link
            href="/seller/offers"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-white/80 transition-colors hover:border-white/60 hover:text-white"
          >
            Review negotiations
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active portfolio value"
          value={formatBDT(data.portfolioValue)}
          icon="building"
          tone="gold"
          hint={`${data.approved} approved of ${data.totalListings} total listings.`}
        />
        <StatCard
          label="Pending offers"
          value={data.offerCount}
          icon="file"
          tone={data.offerCount > 0 ? "warning" : "neutral"}
          hint={`${formatBDT(data.activeOfferValue)} in active bids awaiting your decision.`}
        />
        <StatCard
          label="Open inquiries"
          value={data.inquiryCount}
          icon="inbox"
          hint="New and in-review buyer leads across your portfolio."
        />
        <StatCard
          label="Viewing requests"
          value={data.viewingCount}
          icon="calendar"
          hint="Pending private tours waiting for confirmation."
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader
            title="My managed properties"
            description="Live moderation status and engagement on the marketplace."
            action={
              <Button href="/seller/listings" variant="ghost" size="sm">
                Manage all
                <ArrowRight className="size-3.5" />
              </Button>
            }
          />
          {data.topListings.length === 0 ? (
            <EmptyState
              title="No properties listed yet"
              description="Create your first listing to reach verified buyers across Dhaka and Chattogram."
              action={
                <Button href="/seller/listings" size="sm">
                  Create listing
                </Button>
              }
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Property</Th>
                  <Th>Status</Th>
                  <Th>Price</Th>
                  <Th>Views</Th>
                </tr>
              </thead>
              <tbody>
                {data.topListings.map((listing) => (
                  <tr key={listing.id} className="transition-colors hover:bg-surface-container-low/60">
                    <Td>
                      <Link
                        href={`/properties/${listing.id}`}
                        className="font-medium hover:text-tertiary"
                      >
                        {listing.title}
                      </Link>
                    </Td>
                    <Td>
                      <StatusBadge status={listing.status} />
                    </Td>
                    <Td className="whitespace-nowrap text-xs">{formatBDT(listing.price)}</Td>
                    <Td className="text-[0.8rem]">{formatNumber(listing.views)}</Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Seller accreditation"
              description="KYC and ownership deed verification status."
              action={
                <span className="grid size-9 place-items-center rounded-full bg-tertiary-light text-tertiary">
                  <ShieldCheck className="size-4" />
                </span>
              }
            />
            <div className="space-y-3 px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-secondary">Verification</span>
                <StatusBadge status={kycStatus} label={kycLabel} />
              </div>
              {data.kyc ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8rem]">
                    <span className="text-secondary">Document</span>
                    <span className="font-medium">{data.kyc.idType}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8rem]">
                    <span className="text-secondary">ID reference</span>
                    <span className="font-medium">{data.kyc.idNumberMasked}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8rem]">
                    <span className="text-secondary">Submitted</span>
                    <span className="font-medium">{formatDate(data.kyc.createdAt)}</span>
                  </div>
                </>
              ) : (
                <p className="text-[0.8rem] leading-relaxed text-secondary">
                  Submit your NID and ownership deed to unlock priority listing placement.
                </p>
              )}
              <Button href="/seller/verification" variant="ghost" size="sm" className="w-full">
                {data.kyc ? "View verification" : "Start verification"}
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Recent buyer inquiries"
              action={
                <Button href="/seller/inquiries" variant="ghost" size="sm">
                  Open
                </Button>
              }
            />
            {data.recentInquiries.length === 0 ? (
              <EmptyState
                title="No inquiries yet"
                description="Buyer questions will appear here as soon as your listings go live."
              />
            ) : (
              <ul className="divide-y divide-outline-variant/70">
                {data.recentInquiries.map((inquiry) => (
                  <li key={inquiry.id} className="px-5 py-4 sm:px-6">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{inquiry.buyer}</p>
                      <span className="shrink-0 text-[0.62rem] text-secondary">
                        {timeAgo(inquiry.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[0.78rem] leading-relaxed text-secondary">
                      {inquiry.message}
                    </p>
                    <p className="mt-1 truncate text-[0.68rem] font-medium text-tertiary">
                      Re: {inquiry.title}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Purchase offers requiring decision"
          description="Direct buyer bids and lease applications awaiting your response."
          action={
            <Button href="/seller/offers" variant="ghost" size="sm">
              Open negotiation desk
              <ArrowRight className="size-3.5" />
            </Button>
          }
        />
        {data.pendingOffers.length === 0 ? (
          <EmptyState
            title="No pending offers"
            description="New buyer offers and counter-offers will appear here for review."
          />
        ) : (
          <div className="grid gap-4 px-5 py-5 sm:grid-cols-2 sm:px-6">
            {data.pendingOffers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-2xl border border-outline-variant bg-surface-container-low p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <StatusBadge
                      status={offer.status}
                      label={
                        OFFER_STATUS_LABELS[offer.status as keyof typeof OFFER_STATUS_LABELS] ??
                        offer.status
                      }
                    />
                    <p className="mt-2 truncate text-sm font-semibold">{offer.title}</p>
                    <p className="text-[0.7rem] text-secondary">From {offer.buyer}</p>
                  </div>
                  <p className="font-display text-xl leading-none">{formatBDT(offer.amount)}</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button href="/seller/offers" size="sm" className="flex-1">
                    Review &amp; respond
                  </Button>
                  <Button href={`/properties/${offer.listingId}`} variant="ghost" size="sm">
                    View listing
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
