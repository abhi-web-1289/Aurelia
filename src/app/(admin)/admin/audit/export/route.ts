import { getCurrentUser } from "@/server/auth/dal";
import { can } from "@/server/auth/permissions";
import { writeAudit } from "@/server/audit";
import { getAuditLogsForExport } from "@/server/queries/admin";
import { ADMIN_ROLE_LABELS } from "@/lib/constants";
import { titleCase } from "@/lib/format";

export const dynamic = "force-dynamic";

function csvCell(value: string | null | undefined): string {
  let text = (value ?? "").replaceAll('"', '""');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text}"`;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (
    !user ||
    user.role !== "ADMIN" ||
    !can(user.adminRole, "view_audit_log") ||
    !can(user.adminRole, "export_data")
  ) {
    return new Response("You do not have permission to export the audit log.", {
      status: 403,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const { searchParams } = new URL(request.url);
  const moduleFilter = searchParams.get("module")?.trim() || undefined;
  const q = searchParams.get("q")?.trim().slice(0, 120) || undefined;
  const rows = await getAuditLogsForExport({ module: moduleFilter, q });

  const header = [
    "Timestamp (UTC)",
    "Actor",
    "Admin role",
    "Action",
    "Module",
    "Target",
    "IP address",
    "Details",
  ];

  const lines = [
    header.map(csvCell).join(","),
    ...rows.map((log) =>
      [
        log.createdAt,
        log.actor,
        log.role
          ? (ADMIN_ROLE_LABELS[log.role as keyof typeof ADMIN_ROLE_LABELS] ??
            titleCase(log.role))
          : "",
        titleCase(log.action),
        log.module,
        log.target,
        log.ip,
        log.details,
      ]
        .map(csvCell)
        .join(","),
    ),
  ];

  const filters = [
    moduleFilter ? `module "${moduleFilter}"` : null,
    q ? `search "${q}"` : null,
  ].filter(Boolean);

  await writeAudit({
    actorId: user.id,
    action: "AUDIT_LOG_EXPORTED",
    module: "Audit Log",
    target: `${rows.length} entries`,
    details:
      filters.length > 0
        ? `Filters: ${filters.join(", ")}.`
        : "Full log exported.",
  });

  const filename = `estatex-audit-${new Date().toISOString().slice(0, 10)}.csv`;

  return new Response(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
