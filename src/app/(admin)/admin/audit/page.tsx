import type { Metadata } from "next";
import { ArrowLeft, Download, ShieldCheck } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Input, Select } from "@/components/ui/form-field";
import { Pagination } from "@/components/ui/pagination";
import { TableWrap, Td, Th } from "@/components/ui/table";
import { requireAdminPermission } from "@/server/auth/dal";
import {
  getAuditLogs,
  getAuditModules,
  getAuditOverview,
} from "@/server/queries/admin";
import { ADMIN_ROLE_LABELS, type StatusTone } from "@/lib/constants";
import { formatDateTime, timeAgo, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Audit Log" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PAGE_SIZE = 40;
const QUERY_LIMIT = 120;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function actionTone(action: string): StatusTone {
  const value = action.toUpperCase();
  if (
    value.includes("REJECT") ||
    value.includes("SUSPEND") ||
    value.includes("FAIL") ||
    value.includes("PURGE")
  ) {
    return "danger";
  }
  if (
    value.includes("APPROV") ||
    value.includes("VERIFIED") ||
    value.includes("COMPLETED") ||
    value.includes("EXPORTED") ||
    value.includes("SENT")
  ) {
    return "success";
  }
  if (value.includes("REQUEST") || value.includes("PENDING") || value.includes("ISSUED")) {
    return "warning";
  }
  if (value.includes("REFUND")) return "info";
  return "neutral";
}

export default async function AuditLogPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdminPermission("view_audit_log");

  const raw = await searchParams;
  const query = first(raw.q)?.trim().slice(0, QUERY_LIMIT) || undefined;
  const moduleFilter = first(raw.module)?.trim() || undefined;
  const requestedPage = Number(first(raw.page) ?? "1");
  const page = Number.isFinite(requestedPage) && requestedPage >= 1 ? Math.floor(requestedPage) : 1;

  const [log, modules, overview] = await Promise.all([
    getAuditLogs({ module: moduleFilter, q: query, page, pageSize: PAGE_SIZE }),
    getAuditModules(),
    getAuditOverview(),
  ]);

  const start = log.total === 0 ? 0 : (log.page - 1) * PAGE_SIZE + 1;
  const end = Math.min(log.total, log.page * PAGE_SIZE);
  const hasFilters = Boolean(query || moduleFilter);

  const exportParams = new URLSearchParams();
  if (moduleFilter) exportParams.set("module", moduleFilter);
  if (query) exportParams.set("q", query);
  const exportHref = `/admin/audit/export${
    exportParams.toString() ? `?${exportParams.toString()}` : ""
  }`;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Append-only security trail
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Audit log</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Every privileged action across moderation, verification, finance, content and support
            is recorded here with its actor, target and request metadata.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={exportHref} className={buttonVariants({ variant: "gold", size: "sm" })}>
            <Download className="size-3.5" />
            Export CSV
          </a>
          <Button href="/admin" variant="ghost" size="sm">
            <ArrowLeft className="size-3.5" />
            Dashboard
          </Button>
        </div>
      </header>

      <Alert tone="info">
        <span className="inline-flex items-start gap-2">
          <ShieldCheck className="mt-px size-4 shrink-0" />
          <span>
            <strong>Immutable by design.</strong> Entries cannot be edited or deleted from the app.
            CSV exports respect the active filters, reflect the newest 5,000 matching events, and
            are themselves recorded as an audit event.
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total events"
          value={overview.total}
          icon="chart"
          hint="All privileged and marketplace actions recorded to date."
        />
        <StatCard
          label="Last 24 hours"
          value={overview.last24h}
          icon="calendar"
          tone={overview.last24h > 0 ? "warning" : "neutral"}
          hint="Events written in the most recent 24-hour window."
        />
        <StatCard
          label="Active actors"
          value={overview.actors}
          icon="users"
          hint="Distinct staff or system identities that have written entries."
        />
        <StatCard
          label="Modules covered"
          value={overview.modules}
          icon="file"
          hint="Operational areas represented in the trail."
        />
      </section>

      <Card>
        <form method="get" className="flex flex-wrap items-end gap-3 px-5 py-4 sm:px-6">
          <FormField label="Search events" htmlFor="audit-q" className="min-w-[220px] flex-1">
            <Input
              id="audit-q"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Actor, action, module, target or details"
            />
          </FormField>
          <FormField label="Module" htmlFor="audit-module" className="min-w-[180px]">
            <Select id="audit-module" name="module" defaultValue={moduleFilter ?? ""}>
              <option value="">All modules</option>
              {moduleFilter && !modules.includes(moduleFilter) ? (
                <option value={moduleFilter}>{moduleFilter}</option>
              ) : null}
              {modules.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm">
              Apply
            </Button>
            {hasFilters ? (
              <Button href="/admin/audit" variant="ghost" size="sm">
                Reset
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader
          title="Event stream"
          description={
            log.total > 0
              ? `Showing ${start}–${end} of ${log.total} matching event${
                  log.total === 1 ? "" : "s"
                }, newest first.`
              : "Newest first."
          }
        />
        {log.rows.length === 0 ? (
          <EmptyState
            title="No audit events found"
            description={
              hasFilters
                ? "No entries match the current search and module filter."
                : "Administrative actions will appear here as they happen."
            }
            action={
              hasFilters ? (
                <Button href="/admin/audit" size="sm">
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <TableWrap>
              <thead>
                <tr>
                  <Th className="whitespace-nowrap">When</Th>
                  <Th>Actor</Th>
                  <Th>Action</Th>
                  <Th>Module</Th>
                  <Th>Target &amp; details</Th>
                  <Th className="whitespace-nowrap">IP</Th>
                </tr>
              </thead>
              <tbody>
                {log.rows.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <Td className="whitespace-nowrap">
                      <p className="text-[0.76rem] font-medium">{formatDateTime(entry.createdAt)}</p>
                      <p className="mt-0.5 text-[0.66rem] text-secondary">
                        {timeAgo(entry.createdAt)}
                      </p>
                    </Td>
                    <Td>
                      <p className="text-[0.78rem] font-semibold">{entry.actor}</p>
                      <p className="mt-0.5 text-[0.66rem] text-secondary">
                        {entry.role
                          ? (ADMIN_ROLE_LABELS[
                              entry.role as keyof typeof ADMIN_ROLE_LABELS
                            ] ?? titleCase(entry.role))
                          : "System"}
                      </p>
                    </Td>
                    <Td>
                      <Badge tone={actionTone(entry.action)}>{titleCase(entry.action)}</Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-[0.74rem] text-secondary">
                      {entry.module}
                    </Td>
                    <Td>
                      <p
                        className="max-w-[22rem] truncate text-[0.78rem] font-medium"
                        title={entry.target ?? undefined}
                      >
                        {entry.target ?? "—"}
                      </p>
                      {entry.details ? (
                        <p
                          className="mt-0.5 max-w-[22rem] truncate text-[0.68rem] text-secondary"
                          title={entry.details}
                        >
                          {entry.details}
                        </p>
                      ) : null}
                    </Td>
                    <Td className="whitespace-nowrap font-mono text-[0.68rem] text-secondary">
                      {entry.ip ?? "—"}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
            <div className="px-5 pb-5 sm:px-6">
              <Pagination
                page={log.page}
                pages={log.pages}
                basePath="/admin/audit"
                params={{ q: query, module: moduleFilter }}
              />
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
