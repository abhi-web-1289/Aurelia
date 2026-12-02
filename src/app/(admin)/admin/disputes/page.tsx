import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink, History, Scale, ShieldCheck } from "lucide-react";
import { DisputeResolveForm } from "@/components/forms/dispute-resolve-form";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Input } from "@/components/ui/form-field";
import { requireAdminPermission } from "@/server/auth/dal";
import { getDisputes } from "@/server/queries/admin";
import { DISPUTE_STATUS_LABELS, type StatusTone } from "@/lib/constants";
import { formatDateTimeBD, timeAgo, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Disputes" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const STATUS_TABS = [
  { value: "OPEN", label: "Open" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "DISMISSED", label: "Dismissed" },
  { value: "ALL", label: "All" },
] as const;

type StatusValue = (typeof STATUS_TABS)[number]["value"];

const QUERY_LIMIT = 120;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function disputeStatusLabel(status: string): string {
  return (
    DISPUTE_STATUS_LABELS[status as keyof typeof DISPUTE_STATUS_LABELS] ?? titleCase(status)
  );
}

function historyLabel(action: string): string {
  const status = action.replace(/^DISPUTE_/, "");
  return disputeStatusLabel(status);
}

function historyTone(action: string): StatusTone {
  if (action.endsWith("RESOLVED")) return "success";
  if (action.endsWith("UNDER_REVIEW")) return "warning";
  return "neutral";
}

export default async function DisputesPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdminPermission("resolve_disputes");

  const raw = await searchParams;
  const requested = first(raw.status)?.toUpperCase();
  const status: StatusValue = STATUS_TABS.some((tab) => tab.value === requested)
    ? (requested as StatusValue)
    : "OPEN";
  const query = first(raw.q)?.trim().slice(0, QUERY_LIMIT) || undefined;

  const allDisputes = await getDisputes();

  const counts: Record<StatusValue, number> = {
    OPEN: allDisputes.filter((dispute) => dispute.status === "OPEN").length,
    UNDER_REVIEW: allDisputes.filter((dispute) => dispute.status === "UNDER_REVIEW").length,
    RESOLVED: allDisputes.filter((dispute) => dispute.status === "RESOLVED").length,
    DISMISSED: allDisputes.filter((dispute) => dispute.status === "DISMISSED").length,
    ALL: allDisputes.length,
  };

  const needle = query?.toLowerCase();
  const matching = needle
    ? allDisputes.filter((dispute) =>
        [
          dispute.subject,
          dispute.details,
          dispute.openedBy,
          dispute.against ?? "",
          dispute.listing?.title ?? "",
          dispute.resolution ?? "",
          disputeStatusLabel(dispute.status),
          ...dispute.history.flatMap((entry) => [
            entry.actor,
            entry.details ?? "",
            historyLabel(entry.action),
          ]),
        ].some((value) => value.toLowerCase().includes(needle)),
      )
    : allDisputes;
  const disputes =
    status === "ALL"
      ? matching
      : matching.filter((dispute) => dispute.status === status);

  const statusHref = (value: StatusValue) => {
    const params = new URLSearchParams({ status: value });
    if (query) params.set("q", query);
    return `/admin/disputes?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Operations &middot; dispute mediation
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Disputes &amp; mediation</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Mediate disputes raised between buyers, sellers and advisors. Record a decision note for
            every review, resolution or dismissal — each change is written to the append-only audit
            trail.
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
            <strong>Moderator-only mediation.</strong> Starting a review, resolving a dispute or
            dismissing it all require a decision note. Resolution history is kept from the audit
            trail, and timestamps use Bangladesh Standard Time (GMT+6).
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open disputes"
          value={counts.OPEN}
          icon="scale"
          tone={counts.OPEN > 0 ? "warning" : "success"}
          hint="New disputes awaiting first review."
        />
        <StatCard
          label="Under review"
          value={counts.UNDER_REVIEW}
          icon="shield"
          tone={counts.UNDER_REVIEW > 0 ? "warning" : "neutral"}
          hint="Disputes with an active mediation review."
        />
        <StatCard
          label="Resolved"
          value={counts.RESOLVED}
          icon="file"
          tone="success"
          hint="Disputes closed with a recorded decision."
        />
        <StatCard
          label="Dismissed"
          value={counts.DISMISSED}
          icon="flag"
          tone="neutral"
          hint="Disputes reviewed and found not to require action."
        />
      </section>

      <Card>
        <form method="get" className="flex flex-wrap items-end gap-3 px-5 py-4 sm:px-6">
          <input type="hidden" name="status" value={status} />
          <FormField label="Search disputes" htmlFor="disputes-q" className="min-w-[220px] flex-1">
            <Input
              id="disputes-q"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Subject, details, parties, listing or decision notes"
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

      {disputes.length === 0 ? (
        <Card>
          <EmptyState
            title="No disputes in this queue"
            description={
              query
                ? "No disputes match the current search and status filter."
                : "Nothing is waiting for mediation in this state."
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
          {disputes.map((dispute) => {
            const active = dispute.status === "OPEN" || dispute.status === "UNDER_REVIEW";
            const statusLabel = disputeStatusLabel(dispute.status);

            return (
              <Card key={dispute.id} className="flex flex-col">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant px-5 py-4 sm:px-6">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="neutral">
                        <Scale className="size-3" />
                        Dispute
                      </Badge>
                      <StatusBadge status={dispute.status} label={statusLabel} />
                    </div>
                    <h2 className="mt-2 text-lg leading-tight">{dispute.subject}</h2>
                    <p className="mt-1 text-[0.68rem] text-secondary">
                      Opened by {dispute.openedBy} &middot; {formatDateTimeBD(dispute.createdAt)}{" "}
                      &middot; {timeAgo(dispute.createdAt)}
                    </p>
                  </div>
                  {dispute.listing ? (
                    <Button href={`/properties/${dispute.listing.id}`} variant="ghost" size="sm">
                      <ExternalLink className="size-3.5" />
                      View listing
                    </Button>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-3">
                      <p className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-secondary">
                        Opened by
                      </p>
                      <Link
                        href={`/admin/users?q=${encodeURIComponent(dispute.openedBy)}`}
                        className="mt-0.5 block truncate text-sm font-semibold underline-offset-4 hover:underline"
                      >
                        {dispute.openedBy}
                      </Link>
                    </div>
                    <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-3">
                      <p className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-secondary">
                        Against
                      </p>
                      {dispute.against ? (
                        <Link
                          href={`/admin/users?q=${encodeURIComponent(dispute.against)}`}
                          className="mt-0.5 block truncate text-sm font-semibold underline-offset-4 hover:underline"
                        >
                          {dispute.against}
                        </Link>
                      ) : (
                        <p className="mt-0.5 text-sm font-semibold text-secondary">
                          No counterparty recorded
                        </p>
                      )}
                    </div>
                  </div>

                  {dispute.listing ? (
                    <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-3">
                      <p className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-secondary">
                        Related listing
                      </p>
                      <Link
                        href={`/properties/${dispute.listing.id}`}
                        className="mt-0.5 flex items-center gap-2 truncate text-sm font-semibold underline-offset-4 hover:underline"
                      >
                        {dispute.listing.title}
                        <ExternalLink className="size-3.5 shrink-0" />
                      </Link>
                    </div>
                  ) : null}

                  <div>
                    <p className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-secondary">
                      Details
                    </p>
                    <p className="mt-1 whitespace-pre-line text-[0.8rem] leading-relaxed text-secondary">
                      {dispute.details}
                    </p>
                  </div>

                  {dispute.resolution ? (
                    <div className="rounded-xl border border-outline-variant bg-surface px-3.5 py-3 text-[0.74rem] leading-relaxed text-secondary">
                      <p>
                        <strong className="text-on-surface">Current decision note:</strong>{" "}
                        {dispute.resolution}
                      </p>
                      <p className="mt-1 text-[0.66rem]">
                        Last updated {formatDateTimeBD(dispute.updatedAt)} &middot;{" "}
                        {timeAgo(dispute.updatedAt)}
                      </p>
                    </div>
                  ) : null}

                  {dispute.history.length > 0 ? (
                    <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-3">
                      <p className="flex items-center gap-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        <History className="size-3" />
                        Resolution history
                      </p>
                      <ol className="mt-2.5 space-y-3">
                        {dispute.history.map((entry) => (
                          <li
                            key={entry.id}
                            className="border-l-2 border-outline-variant pl-3"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge tone={historyTone(entry.action)}>
                                {historyLabel(entry.action)}
                              </Badge>
                              <span className="text-[0.62rem] text-secondary">
                                {formatDateTimeBD(entry.createdAt)} &middot; {entry.actor}
                              </span>
                            </div>
                            {entry.details ? (
                              <p className="mt-1 text-[0.72rem] leading-relaxed text-secondary">
                                {entry.details}
                              </p>
                            ) : null}
                          </li>
                        ))}
                      </ol>
                    </div>
                  ) : null}

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/70 pt-3">
                    <span className="text-[0.68rem] text-secondary">
                      {active
                        ? "Awaiting a mediation decision."
                        : "Decision recorded in the audit trail."}
                    </span>
                    {active ? (
                      <DisputeResolveForm
                        disputeId={dispute.id}
                        disputeLabel={dispute.subject}
                        status={dispute.status}
                      />
                    ) : (
                      <Badge tone={dispute.status === "RESOLVED" ? "success" : "neutral"}>
                        {statusLabel}
                      </Badge>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
