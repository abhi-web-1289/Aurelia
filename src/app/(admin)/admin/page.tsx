import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/server/auth/dal";
import { can, type AdminPermission } from "@/server/auth/permissions";
import { getAdminDashboard } from "@/server/queries/admin";
import {
  ADMIN_ROLE_LABELS,
  MODERATION_LABELS,
  REPORT_STATUS_LABELS,
  type StatusTone,
} from "@/lib/constants";
import { formatBDT, formatNumber, hoursSince, timeAgo, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Operations Dashboard" };
export const dynamic = "force-dynamic";

const WORKSPACES: { permission: AdminPermission; href: string; label: string }[] = [
  { permission: "moderate_listings", href: "/admin/moderation", label: "Review moderation queue" },
  { permission: "verify_kyc", href: "/admin/kyc", label: "Review KYC submissions" },
  { permission: "handle_reports", href: "/admin/reports", label: "Triage fraud reports" },
  { permission: "resolve_disputes", href: "/admin/disputes", label: "Mediate open disputes" },
  { permission: "view_users", href: "/admin/users", label: "Open user registry" },
  { permission: "support_actions", href: "/admin/support", label: "Open support tools" },
  { permission: "manage_finance", href: "/admin/billing", label: "Open billing & refunds" },
  { permission: "manage_cms", href: "/admin/cms", label: "Manage neighborhoods" },
  { permission: "send_broadcasts", href: "/admin/communications", label: "Send a broadcast" },
  { permission: "view_analytics", href: "/admin/analytics", label: "View analytics" },
  { permission: "system_settings", href: "/admin/settings", label: "Open system settings" },
  { permission: "view_audit_log", href: "/admin/audit", label: "Open audit log" },
];

function severityTone(severity: string): StatusTone {
  switch (severity.toUpperCase()) {
    case "HIGH":
      return "danger";
    case "MEDIUM":
      return "warning";
    default:
      return "neutral";
  }
}

export default async function AdminDashboardPage() {
  const user = await requireRole("ADMIN");
  const data = await getAdminDashboard();

  const firstName = user.name.split(" ")[0];
  const roleLabel = user.adminRole
    ? (ADMIN_ROLE_LABELS[user.adminRole as keyof typeof ADMIN_ROLE_LABELS] ??
      titleCase(user.adminRole))
    : "Administrator";

  const slaRows = data.slaFeed.map((row) => {
    const hours = hoursSince(row.createdAt);
    const threshold = row.featured ? 4 : 24;
    const state = hours >= threshold ? "breached" : hours >= threshold / 2 ? "warning" : "ok";
    return { ...row, hours, threshold, state };
  });
  const breached = slaRows.filter((row) => row.state === "breached").length;
  const approaching = slaRows.filter((row) => row.state === "warning").length;
  const oldestKyc =
    data.kycPreview.length > 0
      ? Math.max(...data.kycPreview.map((row) => hoursSince(row.createdAt)))
      : 0;

  const canModerate = can(user.adminRole, "moderate_listings");
  const canKyc = can(user.adminRole, "verify_kyc");
  const canReports = can(user.adminRole, "handle_reports");
  const canAudit = can(user.adminRole, "view_audit_log");
  const workspace = WORKSPACES.find((entry) => can(user.adminRole, entry.permission));

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[26px] bg-primary px-6 py-8 text-surface shadow-float sm:px-9 sm:py-10">
        <span className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
          Operations console · {roleLabel}
        </span>
        <h1 className="mt-3 text-3xl leading-tight sm:text-4xl">
          Marketplace command, <em className="italic text-tertiary">{firstName}</em>.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/65">
          <strong className="text-white">{data.pendingListings}</strong> listings and{" "}
          <strong className="text-white">{data.pendingKyc}</strong> identity submissions await
          review. There are{" "}
          <strong className="text-white">{data.openReports}</strong> open fraud{" "}
          {data.openReports === 1 ? "report" : "reports"} and{" "}
          <strong className="text-white">{data.openDisputes}</strong> active{" "}
          {data.openDisputes === 1 ? "dispute" : "disputes"}.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {workspace ? (
            <Button href={workspace.href} variant="gold" size="sm">
              {workspace.label}
              <ArrowRight className="size-3.5" />
            </Button>
          ) : null}
          {canAudit && workspace?.href !== "/admin/audit" ? (
            <Link
              href="/admin/audit"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-white/80 transition-colors hover:border-white/60 hover:text-white"
            >
              Audit trail
            </Link>
          ) : null}
        </div>
      </section>

      <Alert tone="info">
        <span className="inline-flex items-start gap-2">
          <ShieldCheck className="mt-px size-4 shrink-0" />
          <span>
            <strong>Separation of duties active.</strong> Verification officers cannot approve
            listings, only Super Admins can suspend accounts or change system settings, and
            refunds above {formatBDT(data.refundThreshold)} require Super Admin approval. Every
            privileged action is written to the audit log.
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Pending moderation"
          value={data.pendingListings}
          icon="building"
          tone={breached > 0 ? "danger" : data.pendingListings > 0 ? "warning" : "success"}
          hint={`${breached} past SLA · ${approaching} approaching the deadline. Featured listings have a 4h target.`}
        />
        <StatCard
          label="Pending KYC / documents"
          value={data.pendingKyc}
          icon="shield"
          tone={data.pendingKyc > 0 ? "warning" : "success"}
          hint={
            oldestKyc > 0
              ? `Oldest submission is ${oldestKyc}h old. Identity and ownership checks await review.`
              : "No identity submissions waiting for verification."
          }
        />
        <StatCard
          label="Open fraud reports"
          value={data.openReports}
          icon="flag"
          tone={data.openReports > 0 ? "danger" : "success"}
          hint="Open and under-investigation reports across listings and users."
        />
        <StatCard
          label="Open disputes"
          value={data.openDisputes}
          icon="scale"
          hint="Buyer–seller mediation cases awaiting a resolution."
        />
        <StatCard
          label="Succeeded payment volume"
          value={formatBDT(data.revenue)}
          icon="card"
          tone="gold"
          hint="All-time captured payments recorded in the ledger."
        />
        <StatCard
          label="Registered users"
          value={formatNumber(data.usersCount)}
          icon="users"
          hint={`${data.approvedListings} approved listings · ${formatNumber(data.totalViews)} lifetime views.`}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader
            title="Moderation SLA feed"
            description="Pending listings ordered by age. Featured listings are breached after 4 hours, all others after 24 hours."
            action={
              canModerate ? (
                <Button href="/admin/moderation" variant="ghost" size="sm">
                  Open queue
                  <ArrowRight className="size-3.5" />
                </Button>
              ) : undefined
            }
          />
          {slaRows.length === 0 ? (
            <EmptyState
              title="Moderation queue is clear"
              description="No listings are waiting for review or changes right now."
            />
          ) : (
            <ul className="divide-y divide-outline-variant/70">
              {slaRows.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6"
                >
                  {row.imageUrl ? (
                    <Image
                      src={row.imageUrl}
                      alt={row.title}
                      width={56}
                      height={56}
                      className="size-14 shrink-0 rounded-xl border border-outline-variant object-cover"
                    />
                  ) : (
                    <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-outline-variant bg-surface-container text-[0.55rem] uppercase tracking-[0.12em] text-secondary">
                      No photo
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{row.title}</p>
                    <p className="mt-0.5 truncate text-[0.7rem] text-secondary">
                      {row.seller} · {row.neighborhood}
                    </p>
                    <p className="mt-1 text-[0.66rem] text-secondary">
                      {formatBDT(row.price)} · submitted {timeAgo(row.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      status={row.status}
                      label={
                        MODERATION_LABELS[row.status as keyof typeof MODERATION_LABELS] ??
                        titleCase(row.status)
                      }
                    />
                    {row.featured ? <Badge tone="warning">Featured</Badge> : null}
                    <Badge
                      tone={
                        row.state === "breached"
                          ? "danger"
                          : row.state === "warning"
                            ? "warning"
                            : "neutral"
                      }
                      className="whitespace-nowrap"
                    >
                      <span title={`SLA target: ${row.threshold} hours`}>{row.hours}h open</span>
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Latest security & moderation events"
            description="Append-only audit stream of privileged actions."
            action={
              canAudit ? (
                <Button href="/admin/audit" variant="ghost" size="sm">
                  Full log
                </Button>
              ) : undefined
            }
          />
          {data.recentAudit.length === 0 ? (
            <EmptyState
              title="No audit entries yet"
              description="Actions taken by administrators will appear here."
            />
          ) : (
            <ul className="divide-y divide-outline-variant/70">
              {data.recentAudit.map((log) => (
                <li key={log.id} className="px-5 py-4 sm:px-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold">{titleCase(log.action)}</p>
                    <span className="shrink-0 text-[0.62rem] text-secondary">
                      {timeAgo(log.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-[0.7rem] text-secondary">
                    {log.actor} · {log.module}
                    {log.role
                      ? ` · ${ADMIN_ROLE_LABELS[log.role as keyof typeof ADMIN_ROLE_LABELS] ?? titleCase(log.role)}`
                      : ""}
                  </p>
                  {log.target ? (
                    <p className="mt-1 truncate text-[0.68rem] font-medium text-tertiary">
                      {log.target}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="KYC review preview"
            description="Oldest identity and ownership submissions in the verification queue."
            action={
              canKyc ? (
                <Button href="/admin/kyc" variant="ghost" size="sm">
                  Open KYC
                  <ArrowRight className="size-3.5" />
                </Button>
              ) : undefined
            }
          />
          {data.kycPreview.length === 0 ? (
            <EmptyState
              title="No pending KYC"
              description="Every identity submission has been reviewed."
            />
          ) : (
            <ul className="divide-y divide-outline-variant/70">
              {data.kycPreview.map((submission) => (
                <li
                  key={submission.id}
                  className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6"
                >
                  <Avatar name={submission.user} size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{submission.user}</p>
                    <p className="truncate text-[0.7rem] text-secondary">{submission.email}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[0.68rem] font-medium">{submission.idType}</p>
                    <p className="text-[0.62rem] text-secondary">
                      {timeAgo(submission.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Fraud & report triage"
            description="Open reports raised against listings and user accounts."
            action={
              canReports ? (
                <Button href="/admin/reports" variant="ghost" size="sm">
                  Open reports
                  <ArrowRight className="size-3.5" />
                </Button>
              ) : undefined
            }
          />
          {data.reportsPreview.length === 0 ? (
            <EmptyState
              title="No open reports"
              description="There are no fraud or policy reports awaiting triage."
            />
          ) : (
            <ul className="divide-y divide-outline-variant/70">
              {data.reportsPreview.map((report) => (
                <li
                  key={report.id}
                  className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={severityTone(report.severity)}>{report.severity}</Badge>
                      <StatusBadge
                        status={report.status}
                        label={
                          REPORT_STATUS_LABELS[
                            report.status as keyof typeof REPORT_STATUS_LABELS
                          ] ?? titleCase(report.status)
                        }
                      />
                    </div>
                    <p className="mt-1.5 truncate text-sm font-semibold">{report.target}</p>
                    <p className="truncate text-[0.7rem] text-secondary">{report.reason}</p>
                  </div>
                  <span className="shrink-0 text-[0.62rem] text-secondary">
                    {timeAgo(report.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
