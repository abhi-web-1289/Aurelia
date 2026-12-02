import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink, ShieldCheck } from "lucide-react";
import { ReportResolveForm } from "@/components/forms/report-resolve-form";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Input } from "@/components/ui/form-field";
import { requireAdminPermission } from "@/server/auth/dal";
import { getReports } from "@/server/queries/admin";
import { REPORT_STATUS_LABELS, type StatusTone } from "@/lib/constants";
import { formatDateTimeBD, timeAgo, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Fraud & Reports" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const STATUS_TABS = [
  { value: "OPEN", label: "Open" },
  { value: "UNDER_INVESTIGATION", label: "Under investigation" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "DISMISSED", label: "Dismissed" },
  { value: "ALL", label: "All" },
] as const;

type StatusValue = (typeof STATUS_TABS)[number]["value"];

const QUERY_LIMIT = 120;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function severityTone(severity: string): StatusTone {
  const value = severity.trim().toUpperCase();
  if (value === "HIGH" || value === "CRITICAL") return "danger";
  if (value === "MEDIUM") return "warning";
  if (value === "LOW") return "success";
  return "neutral";
}

export default async function ReportsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdminPermission("handle_reports");

  const raw = await searchParams;
  const requested = first(raw.status)?.toUpperCase();
  const status: StatusValue = STATUS_TABS.some((tab) => tab.value === requested)
    ? (requested as StatusValue)
    : "OPEN";
  const query = first(raw.q)?.trim().slice(0, QUERY_LIMIT) || undefined;

  const allReports = await getReports();

  const counts: Record<StatusValue, number> = {
    OPEN: allReports.filter((report) => report.status === "OPEN").length,
    UNDER_INVESTIGATION: allReports.filter(
      (report) => report.status === "UNDER_INVESTIGATION",
    ).length,
    RESOLVED: allReports.filter((report) => report.status === "RESOLVED").length,
    DISMISSED: allReports.filter((report) => report.status === "DISMISSED").length,
    ALL: allReports.length,
  };

  const needle = query?.toLowerCase();
  const matching = needle
    ? allReports.filter((report) =>
        [
          report.target,
          report.reasonCategory,
          report.details,
          report.reportedBy,
          report.severity,
          report.targetType,
        ].some((value) => value.toLowerCase().includes(needle)),
      )
    : allReports;
  const reports =
    status === "ALL" ? matching : matching.filter((report) => report.status === status);

  const statusHref = (value: StatusValue) => {
    const params = new URLSearchParams({ status: value });
    if (query) params.set("q", query);
    return `/admin/reports?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Trust &amp; safety triage
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Fraud &amp; abuse reports</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Investigate reports raised against listings and accounts, record a decision note, and
            keep the marketplace safe. Every status change is written to the append-only audit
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
            <strong>Moderator-only queue.</strong> Starting an investigation, resolving a report or
            dismissing it all require a decision note. Reporters are not exposed to the reported
            party, and timestamps use Bangladesh Standard Time (GMT+6).
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open reports"
          value={counts.OPEN}
          icon="flag"
          tone={counts.OPEN > 0 ? "warning" : "success"}
          hint="New reports awaiting first triage."
        />
        <StatCard
          label="Under investigation"
          value={counts.UNDER_INVESTIGATION}
          icon="shield"
          tone={counts.UNDER_INVESTIGATION > 0 ? "warning" : "neutral"}
          hint="Reports with an active trust & safety review."
        />
        <StatCard
          label="Resolved"
          value={counts.RESOLVED}
          icon="file"
          tone="success"
          hint="Reports closed with a recorded resolution."
        />
        <StatCard
          label="Dismissed"
          value={counts.DISMISSED}
          icon="scale"
          tone="neutral"
          hint="Reports reviewed and found not to require action."
        />
      </section>

      <Card>
        <form method="get" className="flex flex-wrap items-end gap-3 px-5 py-4 sm:px-6">
          <input type="hidden" name="status" value={status} />
          <FormField label="Search reports" htmlFor="reports-q" className="min-w-[220px] flex-1">
            <Input
              id="reports-q"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Target, reason, details, reporter or severity"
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

      {reports.length === 0 ? (
        <Card>
          <EmptyState
            title="No reports in this queue"
            description={
              query
                ? "No reports match the current search and status filter."
                : "Nothing is waiting for triage in this state."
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
          {reports.map((report) => {
            const active =
              report.status === "OPEN" || report.status === "UNDER_INVESTIGATION";
            const targetHref =
              report.targetType === "LISTING"
                ? `/properties/${report.targetId}`
                : `/admin/users?q=${encodeURIComponent(report.target)}`;

            return (
              <Card key={report.id} className="flex flex-col">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant px-5 py-4 sm:px-6">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={severityTone(report.severity)}>
                        {report.severity} severity
                      </Badge>
                      <Badge tone="neutral">{titleCase(report.targetType)}</Badge>
                      <StatusBadge
                        status={report.status}
                        label={
                          REPORT_STATUS_LABELS[
                            report.status as keyof typeof REPORT_STATUS_LABELS
                          ] ?? titleCase(report.status)
                        }
                      />
                    </div>
                    <h2 className="mt-2 text-lg leading-tight">{report.reasonCategory}</h2>
                    <p className="mt-1 text-[0.68rem] text-secondary">
                      Reported by {report.reportedBy} · {formatDateTimeBD(report.createdAt)} ·{" "}
                      {timeAgo(report.createdAt)}
                    </p>
                  </div>
                  <Button href={targetHref} variant="ghost" size="sm">
                    <ExternalLink className="size-3.5" />
                    {report.targetType === "LISTING" ? "View listing" : "Find user"}
                  </Button>
                </div>

                <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
                  <div className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-3">
                    <p className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-secondary">
                      Reported {report.targetType === "LISTING" ? "listing" : "account"}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold">{report.target}</p>
                    <p className="mt-0.5 truncate font-mono text-[0.64rem] text-secondary">
                      {report.targetId}
                    </p>
                  </div>

                  <p className="line-clamp-4 text-[0.8rem] leading-relaxed text-secondary">
                    {report.details}
                  </p>

                  {report.resolution ? (
                    <div className="rounded-xl border border-outline-variant bg-surface px-3.5 py-3 text-[0.74rem] leading-relaxed text-secondary">
                      <p>
                        <strong className="text-on-surface">Decision note:</strong>{" "}
                        {report.resolution}
                      </p>
                      {report.resolvedBy ? (
                        <p className="mt-1 text-[0.66rem]">
                          Recorded by {report.resolvedBy}.
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/70 pt-3">
                    <span className="text-[0.68rem] text-secondary">
                      {active
                        ? "Awaiting a trust & safety decision."
                        : "Decision recorded in the audit trail."}
                    </span>
                    {active ? (
                      <ReportResolveForm
                        reportId={report.id}
                        reportLabel={report.reasonCategory}
                        status={report.status}
                      />
                    ) : (
                      <Badge tone={report.status === "RESOLVED" ? "success" : "neutral"}>
                        {REPORT_STATUS_LABELS[
                          report.status as keyof typeof REPORT_STATUS_LABELS
                        ] ?? titleCase(report.status)}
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
