import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BarChart3, Clock, ShieldCheck, TrendingUp } from "lucide-react";
import { BarList, DonutChart } from "@/components/dashboard/charts";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TableWrap, Td, Th } from "@/components/ui/table";
import { requireAdminPermission } from "@/server/auth/dal";
import { getAnalytics } from "@/server/queries/admin";
import {
  LISTING_PURPOSES,
  MODERATION_LABELS,
  OFFER_STATUS_LABELS,
  VIEWING_STATUS_LABELS,
  type StatusTone,
} from "@/lib/constants";
import { formatBDT, formatDateTimeBD, formatNumber, titleCase } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

const MODERATION_ORDER = [
  "APPROVED",
  "PENDING",
  "CHANGES_REQUESTED",
  "DRAFT",
  "REJECTED",
] as const;
const VIEWING_ORDER = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "DECLINED"] as const;
const OFFER_ORDER = [
  "PENDING",
  "COUNTERED",
  "ACCEPTED",
  "REJECTED",
  "WITHDRAWN",
  "EXPIRED",
] as const;

const STATUS_COLORS: Record<string, string> = {
  APPROVED: "#2e7d32",
  PENDING: "#ed6c02",
  CHANGES_REQUESTED: "#b8956a",
  DRAFT: "#a8a4a0",
  REJECTED: "#b91c1c",
  CONFIRMED: "#0288d1",
  COMPLETED: "#2e7d32",
  CANCELLED: "#a8a4a0",
  DECLINED: "#b91c1c",
  COUNTERED: "#b8956a",
  ACCEPTED: "#2e7d32",
  WITHDRAWN: "#a8a4a0",
  EXPIRED: "#6b6560",
};

const FUNNEL_COLORS = ["bg-primary", "bg-primary/80", "bg-tertiary", "bg-tertiary/70"];

function colorForStatus(status: string): string {
  return STATUS_COLORS[status] ?? "#6b6560";
}

function statusLabel(labels: Record<string, string>, status: string): string {
  return labels[status] ?? titleCase(status);
}

function orderRows(
  rows: { label: string; value: number }[],
  order: readonly string[],
): { label: string; value: number }[] {
  return [...rows].sort((a, b) => {
    const aIndex = order.indexOf(a.label);
    const bIndex = order.indexOf(b.label);
    return (aIndex === -1 ? order.length : aIndex) - (bIndex === -1 ? order.length : bIndex);
  });
}

function formatPercent(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${value.toFixed(1)}%`;
}

function formatDuration(hours: number | null): string {
  if (hours === null || !Number.isFinite(hours)) return "—";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 48) return `${hours.toFixed(1)} hrs`;
  return `${(hours / 24).toFixed(1)} days`;
}

type ResponseSummary = {
  total: number;
  responded: number;
  medianHours: number | null;
  averageHours: number | null;
};

function ResponseMetric({
  title,
  description,
  summary,
}: {
  title: string;
  description: string;
  summary: ResponseSummary;
}) {
  const tone: StatusTone = summary.responded > 0 ? "success" : "neutral";

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-low px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-0.5 text-[0.66rem] leading-relaxed text-secondary">{description}</p>
        </div>
        <Badge tone={tone} className="whitespace-nowrap">
          {summary.responded}/{summary.total} responded
        </Badge>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <dt className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-secondary">
            Median first response
          </dt>
          <dd className="mt-1 font-display text-xl leading-none">
            {formatDuration(summary.medianHours)}
          </dd>
        </div>
        <div>
          <dt className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-secondary">
            Average first response
          </dt>
          <dd className="mt-1 font-display text-xl leading-none">
            {formatDuration(summary.averageHours)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default async function AnalyticsPage() {
  await requireAdminPermission("view_analytics");

  const data = await getAnalytics();
  const generatedAt = new Date().toISOString();

  const totalListings = data.listingsByStatus.reduce((sum, row) => sum + row.value, 0);
  const approvedListings =
    data.listingsByStatus.find((row) => row.label === "APPROVED")?.value ?? 0;
  const awaitingModeration = data.listingsByStatus
    .filter((row) => row.label === "PENDING" || row.label === "CHANGES_REQUESTED")
    .reduce((sum, row) => sum + row.value, 0);
  const totalViewings = data.viewingsByStatus.reduce((sum, row) => sum + row.value, 0);
  const totalOffers = data.offersByStatus.reduce((sum, row) => sum + row.value, 0);

  const { toursBooked, toursCompleted, offersSubmitted, offersAccepted } = data.tourFunnel;
  const tourToOfferRate = toursBooked > 0 ? (offersSubmitted / toursBooked) * 100 : null;
  const offerAcceptanceRate =
    offersSubmitted > 0 ? (offersAccepted / offersSubmitted) * 100 : null;

  const moderationSegments = orderRows(data.listingsByStatus, MODERATION_ORDER).map((row) => ({
    label: statusLabel(MODERATION_LABELS, row.label),
    value: row.value,
    color: colorForStatus(row.label),
  }));
  const viewingSegments = orderRows(data.viewingsByStatus, VIEWING_ORDER).map((row) => ({
    label: statusLabel(VIEWING_STATUS_LABELS, row.label),
    value: row.value,
    color: colorForStatus(row.label),
  }));
  const offerSegments = orderRows(data.offersByStatus, OFFER_ORDER).map((row) => ({
    label: statusLabel(OFFER_STATUS_LABELS, row.label),
    value: row.value,
    color: colorForStatus(row.label),
  }));
  const purposeItems = data.listingsByPurpose
    .map((row) => ({
      label: statusLabel(LISTING_PURPOSES, row.label),
      value: row.value,
    }))
    .sort((a, b) => b.value - a.value);
  const neighborhoodSupply = [...data.neighborhoods].sort((a, b) => b.value - a.value);

  const funnelSteps = [
    { label: "Tours booked", value: toursBooked },
    { label: "Tours completed", value: toursCompleted },
    { label: "Offers submitted", value: offersSubmitted },
    { label: "Offers accepted", value: offersAccepted },
  ];
  const funnelMax = Math.max(1, ...funnelSteps.map((step) => step.value));
  const funnelNotes = [
    "Requests captured from buyers across every listing.",
    `${formatPercent(toursBooked > 0 ? (toursCompleted / toursBooked) * 100 : null)} of booked tours completed.`,
    `${formatPercent(toursBooked > 0 ? (offersSubmitted / toursBooked) * 100 : null)} of booked tours reached an offer.`,
    `${formatPercent(offerAcceptanceRate)} of submitted offers accepted.`,
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Marketplace intelligence
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Analytics &amp; performance</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            A read-only view of marketplace supply, buyer demand and commercial outcomes aggregated
            live from the database. Money is displayed in Bangladeshi Taka and dates use Bangladesh
            Standard Time.
          </p>
          <p className="mt-2 text-[0.68rem] text-secondary">
            Snapshot generated {formatDateTimeBD(generatedAt)}
          </p>
        </div>
        <Button href="/admin" variant="ghost" size="sm">
          <ArrowLeft className="size-3.5" />
          Dashboard
        </Button>
      </header>

      <Alert tone="info">
        <span className="inline-flex items-start gap-2">
          <ShieldCheck className="mt-px size-4 shrink-0" />
          <span>
            <strong>Read-only analytics.</strong> This workspace never mutates marketplace data.
            KPI cards, charts and response-speed metrics are computed from live Prisma aggregates;
            monetary values are in BDT and timestamps use Bangladesh Standard Time (GMT+6).
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Succeeded revenue"
          value={formatBDT(data.revenue)}
          icon="card"
          tone="gold"
          hint="All-time captured payments recorded in the ledger."
        />
        <StatCard
          label="Registered users"
          value={formatNumber(data.totalUsers)}
          icon="users"
          hint="Buyer, seller and administrator accounts across the platform."
        />
        <StatCard
          label="Approved listings"
          value={formatNumber(approvedListings)}
          icon="building"
          tone={approvedListings > 0 ? "success" : "neutral"}
          hint={`${formatNumber(totalListings)} total listings · ${formatNumber(awaitingModeration)} awaiting moderation.`}
        />
        <StatCard
          label="Tour → offer conversion"
          value={formatPercent(tourToOfferRate)}
          icon="chart"
          tone={tourToOfferRate !== null && tourToOfferRate > 0 ? "success" : "neutral"}
          hint={`${formatNumber(offersSubmitted)} offers from ${formatNumber(toursBooked)} tours; ${formatNumber(offersAccepted)} accepted.`}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Supply by moderation status"
            description="Listing records grouped by their current moderation state."
            action={<Badge tone="neutral">{formatNumber(totalListings)} listings</Badge>}
          />
          <CardBody>
            {moderationSegments.length > 0 ? (
              <DonutChart
                segments={moderationSegments}
                centerLabel="Listings"
                centerValue={formatNumber(totalListings)}
              />
            ) : (
              <p className="text-xs text-secondary">No listings have been created yet.</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Supply by purpose"
            description="Sale, rent and new-development inventory across the marketplace."
            action={<Badge tone="neutral">{formatNumber(totalListings)} listings</Badge>}
          />
          <CardBody>
            <BarList items={purposeItems} formatValue={formatNumber} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Viewing pipeline"
            description="Tour requests grouped by their current booking status."
            action={<Badge tone="neutral">{formatNumber(totalViewings)} tours</Badge>}
          />
          <CardBody>
            {viewingSegments.length > 0 ? (
              <DonutChart
                segments={viewingSegments}
                centerLabel="Tours"
                centerValue={formatNumber(totalViewings)}
              />
            ) : (
              <p className="text-xs text-secondary">No viewing requests have been booked yet.</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Offer pipeline"
            description="Submitted offers grouped by their current negotiation status."
            action={<Badge tone="neutral">{formatNumber(totalOffers)} offers</Badge>}
          />
          <CardBody>
            {offerSegments.length > 0 ? (
              <DonutChart
                segments={offerSegments}
                centerLabel="Offers"
                centerValue={formatNumber(totalOffers)}
              />
            ) : (
              <p className="text-xs text-secondary">No offers have been submitted yet.</p>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Tour → offer funnel"
            description="Booking demand converted through completed tours into submitted and accepted offers."
            action={
              <Badge tone="info">
                <TrendingUp className="size-3" />
                Live funnel
              </Badge>
            }
          />
          <CardBody>
            <ol className="space-y-4">
              {funnelSteps.map((step, index) => (
                <li key={step.label}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium">{step.label}</span>
                    <span className="font-display text-xl leading-none">
                      {formatNumber(step.value)}
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-container">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        FUNNEL_COLORS[index % FUNNEL_COLORS.length],
                      )}
                      style={{
                        width: `${Math.max(
                          step.value > 0 ? 4 : 0,
                          (step.value / funnelMax) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-[0.64rem] leading-relaxed text-secondary">
                    {funnelNotes[index]}
                  </p>
                </li>
              ))}
            </ol>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Neighborhood supply"
            description="Published and draft listings grouped by neighborhood."
            action={<Badge tone="neutral">{formatNumber(neighborhoodSupply.length)} areas</Badge>}
          />
          <CardBody>
            <BarList items={neighborhoodSupply} formatValue={formatNumber} />
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Response-speed metrics"
          description="Elapsed time between a buyer request and the first seller response, measured from live inquiry and offer records."
          action={
            <Badge tone="info">
              <Clock className="size-3" />
              First response
            </Badge>
          }
        />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <ResponseMetric
            title="Inquiry first reply"
            description="From inquiry submission to the seller's first reply."
            summary={data.responseTimes.inquiries}
          />
          <ResponseMetric
            title="Offer first decision"
            description="From offer submission to the seller's first counter, acceptance or rejection."
            summary={data.responseTimes.offers}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Top listings by views"
          description="Most-viewed listings across the marketplace with their pricing and demand signals."
          action={
            <Badge tone="info">
              <BarChart3 className="size-3" />
              Top {data.topListings.length}
            </Badge>
          }
        />
        {data.topListings.length === 0 ? (
          <EmptyState
            title="No listings to rank yet"
            description="Top listings will appear here once properties have been created and viewed."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Listing</Th>
                <Th className="text-right">Views</Th>
                <Th className="text-right">Price</Th>
                <Th className="text-right">Offers</Th>
                <Th className="text-right">Inquiries</Th>
              </tr>
            </thead>
            <tbody>
              {data.topListings.map((listing) => (
                <tr key={listing.id}>
                  <Td>
                    <Link
                      href={`/properties/${listing.id}`}
                      className="text-[0.8rem] font-semibold underline-offset-4 hover:underline"
                    >
                      {listing.title}
                    </Link>
                    <p className="mt-0.5 truncate font-mono text-[0.6rem] text-secondary">
                      {listing.id}
                    </p>
                  </Td>
                  <Td className="text-right font-display text-lg">
                    {formatNumber(listing.views)}
                  </Td>
                  <Td className="whitespace-nowrap text-right">{formatBDT(listing.price)}</Td>
                  <Td className="text-right">{formatNumber(listing.offers)}</Td>
                  <Td className="text-right">{formatNumber(listing.inquiries)}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}
