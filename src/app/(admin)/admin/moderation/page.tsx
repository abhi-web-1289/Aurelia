import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Bath, BedDouble, Ruler } from "lucide-react";
import { ModerationDecisionForm } from "@/components/forms/moderation-decision-form";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Input } from "@/components/ui/form-field";
import { requireAdminPermission } from "@/server/auth/dal";
import { can } from "@/server/auth/permissions";
import { getModerationCounts, getModerationQueue } from "@/server/queries/admin";
import { KYC_STATUS_LABELS, MODERATION_LABELS } from "@/lib/constants";
import { formatBDT, formatDate, hoursSince, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Listing Moderation" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const STATUS_TABS = [
  { value: "PENDING", label: "Pending" },
  { value: "CHANGES_REQUESTED", label: "Changes requested" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
] as const;

type StatusValue = (typeof STATUS_TABS)[number]["value"];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ModerationPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireAdminPermission("moderate_listings");
  const raw = await searchParams;
  const requested = first(raw.status)?.toUpperCase();
  const status: StatusValue = STATUS_TABS.some((tab) => tab.value === requested)
    ? (requested as StatusValue)
    : "PENDING";
  const query = first(raw.q)?.trim() || undefined;

  const [queue, counts] = await Promise.all([
    getModerationQueue(status, query),
    getModerationCounts(),
  ]);

  const tabCounts: Record<StatusValue, number> = {
    PENDING: counts.PENDING,
    CHANGES_REQUESTED: counts.CHANGES_REQUESTED,
    APPROVED: counts.APPROVED,
    REJECTED: counts.REJECTED,
    ALL:
      counts.DRAFT +
      counts.PENDING +
      counts.CHANGES_REQUESTED +
      counts.APPROVED +
      counts.REJECTED,
  };

  const items = queue.map((row) => {
    const hours = hoursSince(row.createdAt);
    const threshold = row.featured ? 4 : 24;
    const slaState = hours >= threshold ? "breached" : hours >= threshold / 2 ? "warning" : "ok";
    const priceDelta = row.compAvgPrice
      ? ((row.price - row.compAvgPrice) / row.compAvgPrice) * 100
      : null;
    return { ...row, hours, threshold, slaState, priceDelta };
  });

  const canViewDocs = can(user.adminRole, "view_kyc_docs");

  const statusHref = (value: StatusValue) => {
    const params = new URLSearchParams({ status: value });
    if (query) params.set("q", query);
    return `/admin/moderation?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Listing moderation queue
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">
            Moderation &amp; integrity review
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Verify photos, ownership documents and pricing before listings reach the public
            catalogue. Requests for changes and rejections require a note for the seller.
          </p>
        </div>
        <Button href="/admin" variant="ghost" size="sm">
          <ArrowLeft className="size-3.5" />
          Dashboard
        </Button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pending review"
          value={counts.PENDING}
          icon="building"
          tone={counts.PENDING > 0 ? "warning" : "success"}
          hint="Listings waiting for their first moderation decision."
        />
        <StatCard
          label="Changes requested"
          value={counts.CHANGES_REQUESTED}
          icon="file"
          tone={counts.CHANGES_REQUESTED > 0 ? "warning" : "neutral"}
          hint="Sellers revising listings after a moderation note."
        />
        <StatCard
          label="Approved & live"
          value={counts.APPROVED}
          icon="shield"
          tone="success"
          hint="Residences visible in the public catalogue."
        />
        <StatCard
          label="Rejected"
          value={counts.REJECTED}
          icon="flag"
          tone={counts.REJECTED > 0 ? "danger" : "neutral"}
          hint="Listings closed after review."
        />
      </section>

      <Card>
        <form method="get" className="flex flex-wrap items-end gap-3 px-5 py-4 sm:px-6">
          <input type="hidden" name="status" value={status} />
          <FormField label="Search queue" htmlFor="moderation-q" className="min-w-[220px] flex-1">
            <Input
              id="moderation-q"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Title, seller name or neighbourhood"
            />
          </FormField>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm">
              Apply
            </Button>
            {query ? (
              <Button href={statusHref(status)} variant="ghost" size="sm">
                Reset
              </Button>
            ) : null}
          </div>
        </form>
        <nav className="flex flex-wrap gap-2 border-t border-outline-variant px-5 py-3 sm:px-6">
          {STATUS_TABS.map((tab) => {
            const active = tab.value === status;
            return (
              <Link
                key={tab.value}
                href={statusHref(tab.value)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[0.66rem] font-semibold uppercase tracking-[0.1em] transition-colors ${
                  active
                    ? "border-primary bg-primary text-surface"
                    : "border-outline-variant text-secondary hover:border-primary hover:text-primary"
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[0.6rem] ${
                    active ? "bg-white/15 text-white" : "bg-surface-container text-secondary"
                  }`}
                >
                  {tabCounts[tab.value]}
                </span>
              </Link>
            );
          })}
        </nav>
      </Card>

      {items.length === 0 ? (
        <Card>
          <EmptyState
            title="No listings in this queue"
            description={
              query
                ? "No listings match the current search and status filter."
                : "Nothing is waiting for a decision in this moderation state."
            }
            action={
              query ? (
                <Button href={statusHref(status)} size="sm">
                  Clear search
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {items.map((row) => {
            const active = row.status === "PENDING" || row.status === "CHANGES_REQUESTED";
            const priceTone =
              row.priceDelta === null
                ? "neutral"
                : Math.abs(row.priceDelta) >= 50
                  ? "danger"
                  : Math.abs(row.priceDelta) >= 30
                    ? "warning"
                    : "success";
            const priceLabel =
              row.priceDelta === null
                ? "No neighbourhood comps"
                : `${row.priceDelta > 0 ? "+" : ""}${row.priceDelta.toFixed(0)}% vs area average`;

            return (
              <Card key={row.id} className="flex flex-col overflow-hidden">
                <div className="relative aspect-[16/9] overflow-hidden bg-surface-container">
                  {row.images[0]?.url ? (
                    <Image
                      src={row.images[0].url}
                      alt={row.title}
                      fill
                      sizes="(min-width: 1280px) 46vw, 92vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="grid h-full place-items-center bg-gradient-to-br from-surface-container to-surface-container-high text-[0.62rem] uppercase tracking-[0.2em] text-secondary">
                      No photos supplied
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                    <StatusBadge
                      status={row.status}
                      label={
                        MODERATION_LABELS[row.status as keyof typeof MODERATION_LABELS] ??
                        titleCase(row.status)
                      }
                    />
                    {row.featured ? <Badge tone="warning">Featured</Badge> : null}
                    {row.duplicateImage ? <Badge tone="danger">Duplicate image</Badge> : null}
                  </div>
                  <div className="absolute right-3 top-3">
                    <Badge
                      tone={
                        row.slaState === "breached"
                          ? "danger"
                          : row.slaState === "warning"
                            ? "warning"
                            : "neutral"
                      }
                      className="whitespace-nowrap"
                    >
                      <span title={`SLA target: ${row.threshold} hours`}>
                        {row.hours}h in queue
                      </span>
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        {row.location} · {titleCase(row.purpose)} · {row.type}
                      </p>
                      <h2 className="mt-1 text-xl leading-snug">{row.title}</h2>
                    </div>
                    <p className="font-display text-xl leading-none">{formatBDT(row.price)}</p>
                  </div>

                  <p className="line-clamp-2 text-[0.78rem] leading-relaxed text-secondary">
                    {row.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 border-y border-outline-variant/70 py-2.5 text-[0.72rem] text-secondary">
                    <span className="inline-flex items-center gap-1.5">
                      <BedDouble className="size-3.5" strokeWidth={1.7} />
                      {row.beds ?? "—"} bd
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Bath className="size-3.5" strokeWidth={1.7} />
                      {row.baths ?? "—"} ba
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Ruler className="size-3.5" strokeWidth={1.7} />
                      {row.areaSqFt ? `${row.areaSqFt.toLocaleString("en-IN")} sq ft` : "—"}
                    </span>
                    <span className="ml-auto text-[0.66rem]">
                      Submitted {formatDate(row.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-container-low px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Seller
                      </p>
                      <p className="mt-0.5 truncate text-sm font-semibold">{row.seller.name}</p>
                      <p className="truncate text-[0.68rem] text-secondary">{row.seller.email}</p>
                    </div>
                    <StatusBadge
                      status={row.seller.kycStatus}
                      label={`KYC: ${
                        KYC_STATUS_LABELS[
                          row.seller.kycStatus as keyof typeof KYC_STATUS_LABELS
                        ] ?? titleCase(row.seller.kycStatus)
                      }`}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge tone={row.duplicateImage ? "danger" : "success"}>
                      {row.duplicateImage ? "Duplicate image hash" : "Unique photos"}
                    </Badge>
                    <Badge tone={priceTone}>{priceLabel}</Badge>
                    <Badge tone={row.documents.length > 0 ? "success" : "warning"}>
                      {row.documents.length > 0
                        ? `${row.documents.length} deed document${row.documents.length === 1 ? "" : "s"}`
                        : "No deed attached"}
                    </Badge>
                    {row.reports > 0 ? (
                      <Badge tone="danger">
                        {row.reports} report{row.reports === 1 ? "" : "s"}
                      </Badge>
                    ) : null}
                    {row.saved > 0 ? <Badge tone="neutral">{row.saved} saved</Badge> : null}
                  </div>

                  {row.documents.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2 text-[0.68rem]">
                      <span className="font-semibold uppercase tracking-[0.12em] text-secondary">
                        Documents:
                      </span>
                      {canViewDocs ? (
                        row.documents.map((document) => (
                          <Link
                            key={document.id}
                            href={`/files/${document.fileId}`}
                            target="_blank"
                            className="text-tertiary underline-offset-4 hover:underline"
                          >
                            {document.title}
                          </Link>
                        ))
                      ) : (
                        <span className="text-secondary">
                          Attached — visible to verification officers only.
                        </span>
                      )}
                    </div>
                  ) : null}

                  {row.rejectionReason ? (
                    <p className="rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-[0.74rem] leading-relaxed text-secondary">
                      <strong className="text-on-surface">Decision note:</strong>{" "}
                      {row.rejectionReason}
                    </p>
                  ) : null}

                  {active ? (
                    <ModerationDecisionForm listingId={row.id} />
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/70 pt-3 text-[0.72rem] text-secondary">
                      <span>
                        {row.status === "APPROVED"
                          ? "Approved and live in the catalogue."
                          : "Rejected and closed from the catalogue."}
                      </span>
                      {row.status === "APPROVED" ? (
                        <Button href={`/properties/${row.id}`} variant="ghost" size="sm">
                          View listing
                        </Button>
                      ) : null}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
