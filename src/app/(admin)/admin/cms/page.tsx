import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Map, ShieldCheck } from "lucide-react";
import { NeighborhoodForm } from "@/components/forms/neighborhood-form";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Input } from "@/components/ui/form-field";
import { TableWrap, Td, Th } from "@/components/ui/table";
import { requireAdminPermission } from "@/server/auth/dal";
import { getAdminNeighborhoods } from "@/server/queries/admin";
import { formatBDT, formatDateTimeBD, timeAgo, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "CMS Neighborhoods" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const STATUS_TABS = [
  { value: "ALL", label: "All neighborhoods" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Drafts" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

type StatusValue = (typeof STATUS_TABS)[number]["value"];

const QUERY_LIMIT = 120;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function neighborhoodStatusLabel(status: string): string {
  return titleCase(status);
}

export default async function CmsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdminPermission("manage_cms");

  const raw = await searchParams;
  const requested = first(raw.status)?.toUpperCase();
  const status: StatusValue = STATUS_TABS.some((tab) => tab.value === requested)
    ? (requested as StatusValue)
    : "ALL";
  const query = first(raw.q)?.trim().slice(0, QUERY_LIMIT) || undefined;

  const allNeighborhoods = await getAdminNeighborhoods();

  const counts: Record<StatusValue, number> = {
    ALL: allNeighborhoods.length,
    PUBLISHED: allNeighborhoods.filter(
      (neighborhood) => neighborhood.status === "PUBLISHED",
    ).length,
    DRAFT: allNeighborhoods.filter((neighborhood) => neighborhood.status === "DRAFT").length,
    ARCHIVED: allNeighborhoods.filter((neighborhood) => neighborhood.status === "ARCHIVED")
      .length,
  };

  const featured = allNeighborhoods.filter((neighborhood) => neighborhood.isFeatured).length;
  const listings = allNeighborhoods.reduce(
    (total, neighborhood) => total + neighborhood.listings,
    0,
  );

  const needle = query?.toLowerCase();
  const matching = needle
    ? allNeighborhoods.filter((neighborhood) =>
        [
          neighborhood.name,
          neighborhood.region,
          neighborhoodStatusLabel(neighborhood.status),
        ].some((value) => value.toLowerCase().includes(needle)),
      )
    : allNeighborhoods;
  const neighborhoods =
    status === "ALL"
      ? matching
      : matching.filter((neighborhood) => neighborhood.status === status);

  const statusHref = (value: StatusValue) => {
    const params = new URLSearchParams({ status: value });
    if (query) params.set("q", query);
    return `/admin/cms?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Content management
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">CMS neighborhoods</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Add, edit and publish the neighborhoods that power public filters, homepage cards and
            listing comparisons. Average prices are stored in Bangladeshi Taka and every change is
            written to the audit trail.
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
            <strong>Content manager workspace.</strong> Drafts stay private; published
            neighborhoods appear on the public site. Average prices feed price-vs-comps moderation
            flags. Timestamps use Bangladesh Standard Time (GMT+6).
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Neighborhoods"
          value={counts.ALL}
          icon="building"
          hint={`${featured} featured on the public homepage.`}
        />
        <StatCard
          label="Published"
          value={counts.PUBLISHED}
          icon="chart"
          tone="success"
          hint="Visible in public filters, homepage cards and listing context."
        />
        <StatCard
          label="Drafts"
          value={counts.DRAFT}
          icon="file"
          tone={counts.DRAFT > 0 ? "warning" : "neutral"}
          hint="Prepared internally and hidden from public visitors until published."
        />
        <StatCard
          label="Listings mapped"
          value={listings}
          icon="inbox"
          hint="Properties attached to a neighborhood across the marketplace."
        />
      </section>

      <Card>
        <form method="get" className="flex flex-wrap items-end gap-3 px-5 py-4 sm:px-6">
          <input type="hidden" name="status" value={status} />
          <FormField label="Search neighborhoods" htmlFor="cms-q" className="min-w-[220px] flex-1">
            <Input
              id="cms-q"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Neighborhood name, region or status"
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
                  {counts[tab.value]}
                </span>
              </Link>
            );
          })}
        </nav>
      </Card>

      <Card>
        <CardHeader
          title="Neighborhood directory"
          description={
            neighborhoods.length > 0
              ? `Showing ${neighborhoods.length} neighborhood${
                  neighborhoods.length === 1 ? "" : "s"
                }${query || status !== "ALL" ? " matching the current filters" : ""}.`
              : "Newest changes appear here."
          }
          action={<NeighborhoodForm />}
        />

        {neighborhoods.length === 0 ? (
          <EmptyState
            title="No neighborhoods found"
            description={
              query || status !== "ALL"
                ? "No neighborhoods match the current search and status filter."
                : "Create a neighborhood to start grouping listings and public filters."
            }
            action={
              query || status !== "ALL" ? (
                <Button href="/admin/cms" size="sm">
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Neighborhood</Th>
                <Th>Status</Th>
                <Th className="whitespace-nowrap">Average price</Th>
                <Th>Listings</Th>
                <Th>Homepage</Th>
                <Th className="whitespace-nowrap">Updated</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {neighborhoods.map((neighborhood) => (
                <tr key={neighborhood.id} className="align-top">
                  <Td>
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-surface-container text-secondary">
                        <Map className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[0.82rem] font-semibold">{neighborhood.name}</p>
                        <p className="text-[0.68rem] text-secondary">{neighborhood.region}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <StatusBadge
                      status={neighborhood.status}
                      label={neighborhoodStatusLabel(neighborhood.status)}
                    />
                  </Td>
                  <Td className="whitespace-nowrap">
                    <p className="text-[0.76rem] font-medium">
                      {neighborhood.avgPrice !== null
                        ? formatBDT(neighborhood.avgPrice)
                        : "—"}
                    </p>
                    <p className="mt-0.5 text-[0.62rem] text-secondary">
                      {neighborhood.avgPrice !== null ? "BDT" : "No average set"}
                    </p>
                  </Td>
                  <Td>
                    <span className="text-[0.76rem] font-semibold">
                      {neighborhood.listings}
                    </span>
                    <p className="text-[0.62rem] text-secondary">
                      listing{neighborhood.listings === 1 ? "" : "s"}
                    </p>
                  </Td>
                  <Td>
                    {neighborhood.isFeatured ? (
                      <Badge tone="warning">Featured</Badge>
                    ) : (
                      <span className="text-[0.68rem] text-secondary">—</span>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap">
                    <p className="text-[0.72rem] font-medium">
                      {formatDateTimeBD(neighborhood.updatedAt)}
                    </p>
                    <p className="mt-0.5 text-[0.62rem] text-secondary">
                      {timeAgo(neighborhood.updatedAt)}
                    </p>
                  </Td>
                  <Td className="text-right">
                    <NeighborhoodForm
                      neighborhood={{
                        id: neighborhood.id,
                        name: neighborhood.name,
                        region: neighborhood.region,
                        avgPrice: neighborhood.avgPrice,
                        isFeatured: neighborhood.isFeatured,
                        status: neighborhood.status,
                      }}
                    />
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}
