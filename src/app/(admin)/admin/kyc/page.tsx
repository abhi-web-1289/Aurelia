import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileCheck2, Lock, ShieldCheck } from "lucide-react";
import { KycReviewForm } from "@/components/forms/kyc-review-form";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Input } from "@/components/ui/form-field";
import { requireAdminPermission } from "@/server/auth/dal";
import { can } from "@/server/auth/permissions";
import { getKycCounts, getKycQueue } from "@/server/queries/admin";
import { KYC_STATUS_LABELS, type StatusTone } from "@/lib/constants";
import { formatDate, hoursSince, timeAgo, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "KYC Review" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const STATUS_TABS = [
  { value: "PENDING", label: "Pending review" },
  { value: "VERIFIED", label: "Verified" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
] as const;

type StatusValue = (typeof STATUS_TABS)[number]["value"];

const KYC_SLA_HOURS = 48;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function riskTone(value: string | null): StatusTone {
  const text = (value ?? "").trim().toLowerCase();
  if (!text || text.includes("awaiting") || text.includes("pending")) return "neutral";
  if (text.includes("high") || text.includes("fail") || text.includes("mismatch")) return "danger";
  if (text.includes("medium") || text.includes("partial") || text.includes("review")) {
    return "warning";
  }
  if (
    text.includes("low") ||
    text.includes("clear") ||
    text.includes("pass") ||
    text.includes("match")
  ) {
    return "success";
  }
  return "neutral";
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default async function KycReviewPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireAdminPermission("verify_kyc");
  const raw = await searchParams;
  const requested = first(raw.status)?.toUpperCase();
  const status: StatusValue = STATUS_TABS.some((tab) => tab.value === requested)
    ? (requested as StatusValue)
    : "PENDING";
  const query = first(raw.q)?.trim() || undefined;

  const [queue, overview] = await Promise.all([
    getKycQueue(status, query),
    getKycCounts(),
  ]);
  const { counts, oldestPendingAt } = overview;
  const total = counts.PENDING + counts.VERIFIED + counts.REJECTED;
  const oldestPendingHours = oldestPendingAt ? hoursSince(oldestPendingAt) : 0;
  const canViewDocs = can(user.adminRole, "view_kyc_docs");

  const tabCounts: Record<StatusValue, number> = {
    PENDING: counts.PENDING,
    VERIFIED: counts.VERIFIED,
    REJECTED: counts.REJECTED,
    ALL: total,
  };

  const statusHref = (value: StatusValue) => {
    const params = new URLSearchParams({ status: value });
    if (query) params.set("q", query);
    return `/admin/kyc?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Trust &amp; compliance queue
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">
            KYC &amp; ownership verification
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Review masked identity details, ownership documents and risk signals before granting
            verified-seller status. Decisions notify the seller and are recorded in the audit log.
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
            <strong>Private documents.</strong> Identity and deed files are served only to
            authorised verification officers, and every approval or rejection is written to the
            append-only audit trail. Verification officers cannot approve listings.
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pending review"
          value={counts.PENDING}
          icon="shield"
          tone={
            oldestPendingHours >= KYC_SLA_HOURS
              ? "danger"
              : counts.PENDING > 0
                ? "warning"
                : "success"
          }
          hint={
            oldestPendingAt
              ? `Oldest submission is ${oldestPendingHours}h old. The KYC target is ${KYC_SLA_HOURS}h.`
              : "No identity submissions are waiting for a decision."
          }
        />
        <StatCard
          label="Verified"
          value={counts.VERIFIED}
          icon="file"
          tone="success"
          hint="Identities and ownership documents approved for trusted selling."
        />
        <StatCard
          label="Rejected"
          value={counts.REJECTED}
          icon="flag"
          tone={counts.REJECTED > 0 ? "danger" : "neutral"}
          hint="Submissions the seller must correct and resubmit."
        />
        <StatCard
          label="Total submissions"
          value={total}
          icon="chart"
          hint="Every verification attempt, including resubmissions, across all statuses."
        />
      </section>

      <Card>
        <form method="get" className="flex flex-wrap items-end gap-3 px-5 py-4 sm:px-6">
          <input type="hidden" name="status" value={status} />
          <FormField label="Search submissions" htmlFor="kyc-q" className="min-w-[220px] flex-1">
            <Input
              id="kyc-q"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Seller name, email, ID type or property address"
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

      {queue.length === 0 ? (
        <Card>
          <EmptyState
            title="No submissions in this queue"
            description={
              query
                ? "No KYC submissions match the current search and status filter."
                : "Nothing is waiting for a verification decision in this state."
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
          {queue.map((submission) => {
            const isPending = submission.status === "PENDING";
            const hours = hoursSince(submission.createdAt);
            const slaState =
              hours >= KYC_SLA_HOURS ? "breached" : hours >= KYC_SLA_HOURS / 2 ? "warning" : "ok";

            return (
              <Card key={submission.id} className="flex flex-col">
                <div className="flex flex-wrap items-start gap-3 border-b border-outline-variant px-5 py-4 sm:px-6">
                  <Avatar name={submission.user.name} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-lg leading-tight">{submission.user.name}</h2>
                      <Badge tone="neutral">{titleCase(submission.user.role)}</Badge>
                    </div>
                    <p className="truncate text-xs text-secondary">{submission.user.email}</p>
                    <p className="mt-0.5 truncate text-[0.68rem] text-secondary">
                      {submission.user.phone ?? "No phone on file"}
                      {submission.user.location ? ` · ${submission.user.location}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <StatusBadge
                      status={submission.status}
                      label={
                        KYC_STATUS_LABELS[
                          submission.status as keyof typeof KYC_STATUS_LABELS
                        ] ?? titleCase(submission.status)
                      }
                    />
                    {isPending ? (
                      <Badge
                        tone={
                          slaState === "breached"
                            ? "danger"
                            : slaState === "warning"
                              ? "warning"
                              : "neutral"
                        }
                        className="whitespace-nowrap"
                      >
                        <span title={`KYC target: ${KYC_SLA_HOURS} hours`}>
                          {hours}h in queue
                        </span>
                      </Badge>
                    ) : (
                      <span className="text-[0.62rem] text-secondary">
                        {formatDate(submission.reviewedAt ?? submission.createdAt)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        ID type
                      </dt>
                      <dd className="mt-0.5 font-medium">{submission.idType}</dd>
                    </div>
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Masked ID number
                      </dt>
                      <dd className="mt-0.5 font-mono text-[0.8rem]">
                        {submission.idNumberMasked}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Ownership document
                      </dt>
                      <dd className="mt-0.5 font-medium">
                        {submission.ownershipDocType ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Property address
                      </dt>
                      <dd className="mt-0.5 font-medium">{submission.propertyAddress ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Submitted
                      </dt>
                      <dd className="mt-0.5 font-medium">
                        {formatDate(submission.createdAt)} · {timeAgo(submission.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                        Reviewed
                      </dt>
                      <dd className="mt-0.5 font-medium">
                        {submission.reviewedAt
                          ? `${formatDate(submission.reviewedAt)}${
                              submission.reviewer ? ` · ${submission.reviewer}` : ""
                            }`
                          : "Awaiting review"}
                      </dd>
                    </div>
                  </dl>

                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5">
                      <p className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-secondary">
                        Tamper risk
                      </p>
                      <p className="mt-1">
                        <Badge tone={riskTone(submission.tamperRiskScore)}>
                          {submission.tamperRiskScore ?? "Not scored"}
                        </Badge>
                      </p>
                    </div>
                    <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5">
                      <p className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-secondary">
                        Name match
                      </p>
                      <p className="mt-1">
                        <Badge tone={riskTone(submission.nameMatchScore)}>
                          {submission.nameMatchScore ?? "Not scored"}
                        </Badge>
                      </p>
                    </div>
                    <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5">
                      <p className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-secondary">
                        PEP / sanctions
                      </p>
                      <p className="mt-1">
                        <Badge tone={riskTone(submission.pepSanctionsCheck)}>
                          {submission.pepSanctionsCheck ?? "Not scored"}
                        </Badge>
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-3">
                    <p className="flex items-center gap-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                      <Lock className="size-3" />
                      Uploaded documents
                    </p>
                    {submission.documents.length === 0 ? (
                      <p className="mt-1.5 text-[0.74rem] leading-relaxed text-secondary">
                        No files attached. Confirm identity through alternate channels before
                        approving this submission.
                      </p>
                    ) : canViewDocs ? (
                      <ul className="mt-2 space-y-1.5">
                        {submission.documents.map((document) => (
                          <li key={document.id}>
                            <Link
                              href={`/files/${document.fileId}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 text-[0.78rem] font-medium text-tertiary underline-offset-4 hover:underline"
                            >
                              <FileCheck2 className="size-3.5" />
                              {document.label}
                              <span className="text-[0.66rem] font-normal text-secondary">
                                {document.mimeType === "application/pdf" ? "PDF" : "Image"} ·{" "}
                                {formatBytes(document.sizeBytes)}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1.5 text-[0.74rem] leading-relaxed text-secondary">
                        {submission.documents.length} file
                        {submission.documents.length === 1 ? "" : "s"} attached — visible to
                        authorised verification officers only.
                      </p>
                    )}
                  </div>

                  {submission.notes ? (
                    <p className="rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-[0.74rem] leading-relaxed text-secondary">
                      <strong className="text-on-surface">Notes:</strong> {submission.notes}
                    </p>
                  ) : null}

                  {isPending ? (
                    <KycReviewForm submissionId={submission.id} />
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/70 pt-3 text-[0.72rem] text-secondary">
                      <span>
                        {submission.status === "VERIFIED"
                          ? "Identity and ownership documents approved."
                          : "Seller must correct the submission and resubmit."}
                      </span>
                      <Badge
                        tone={submission.status === "VERIFIED" ? "success" : "danger"}
                      >
                        {KYC_STATUS_LABELS[
                          submission.status as keyof typeof KYC_STATUS_LABELS
                        ] ?? titleCase(submission.status)}
                      </Badge>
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
