import type { AdminRole } from "@prisma/client";

export type AdminPermission =
  | "moderate_listings"
  | "handle_reports"
  | "verify_kyc"
  | "view_kyc_docs"
  | "view_users"
  | "support_actions"
  | "suspend_users"
  | "manage_finance"
  | "process_refunds"
  | "view_invoices"
  | "manage_cms"
  | "system_settings"
  | "view_audit_log"
  | "view_analytics"
  | "export_data"
  | "change_roles"
  | "send_broadcasts"
  | "resolve_disputes";

const RULES: Record<AdminPermission, AdminRole[]> = {
  moderate_listings: ["MODERATOR"],
  handle_reports: ["MODERATOR"],
  verify_kyc: ["VERIFICATION_OFFICER"],
  view_kyc_docs: ["VERIFICATION_OFFICER"],
  view_users: ["SUPPORT_AGENT"],
  support_actions: ["SUPPORT_AGENT"],
  suspend_users: [],
  manage_finance: ["FINANCE_ADMIN"],
  process_refunds: ["FINANCE_ADMIN"],
  view_invoices: ["FINANCE_ADMIN"],
  manage_cms: ["CONTENT_MANAGER"],
  system_settings: [],
  view_audit_log: ["READONLY_ANALYST"],
  view_analytics: ["READONLY_ANALYST"],
  export_data: ["READONLY_ANALYST"],
  change_roles: [],
  send_broadcasts: ["CONTENT_MANAGER"],
  resolve_disputes: ["MODERATOR"],
};

export function can(
  adminRole: AdminRole | string | null | undefined,
  permission: AdminPermission,
): boolean {
  if (!adminRole) return false;
  if (adminRole === "SUPER_ADMIN") return true;
  return RULES[permission].includes(adminRole as AdminRole);
}

export function rolesForPermission(permission: AdminPermission): AdminRole[] {
  return Array.from(new Set<AdminRole>(["SUPER_ADMIN", ...RULES[permission]]));
}
