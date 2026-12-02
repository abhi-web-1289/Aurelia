"use client";

import { useState, useTransition } from "react";
import { Eye, Lock } from "lucide-react";
import { logUserReadOnlyViewAction } from "@/server/actions/admin";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { ADMIN_ROLE_LABELS, KYC_STATUS_LABELS } from "@/lib/constants";
import { formatDate, titleCase } from "@/lib/format";

export type UserReadonlySummary = {
  id: string;
  name: string;
  email: string;
  role: string;
  adminRole: string | null;
  status: string;
  kycStatus: string;
  phone: string | null;
  location: string | null;
  createdAt: string;
  listings: number;
  saved: number;
  offers: number;
  sessions: number;
  inquiries: number;
  viewings: number;
};

export function UserReadonlyView({ user }: { user: UserReadonlySummary }) {
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();

  const openView = () => {
    setOpen(true);
    startTransition(() => {
      void logUserReadOnlyViewAction(user.id).catch(() => {});
    });
  };

  const adminRoleLabel = user.adminRole
    ? (ADMIN_ROLE_LABELS[user.adminRole as keyof typeof ADMIN_ROLE_LABELS] ??
      titleCase(user.adminRole))
    : null;

  const facts = [
    { label: "Email", value: user.email },
    { label: "Phone", value: user.phone ?? "Not on file" },
    { label: "Location", value: user.location ?? "Not on file" },
    { label: "Role", value: titleCase(user.role) },
    { label: "Admin role", value: adminRoleLabel ?? "Not staff" },
    { label: "Member since", value: formatDate(user.createdAt) },
  ];

  const activity = [
    { label: "Listings", value: user.listings },
    { label: "Offers", value: user.offers },
    { label: "Saved homes", value: user.saved },
    { label: "Inquiries", value: user.inquiries },
    { label: "Tours", value: user.viewings },
    { label: "Active sessions", value: user.sessions },
  ];

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={openView}>
        <Eye className="size-3.5" />
        View
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Read-only account view"
        description="Opened through the admin console. This view is recorded in the audit log and no impersonation session is created."
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-start gap-3">
            <Avatar name={user.name} size={48} />
            <div className="min-w-0 flex-1">
              <h3 className="text-lg leading-tight">{user.name}</h3>
              <p className="truncate text-xs text-secondary">{user.email}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone={user.role === "ADMIN" ? "info" : "neutral"}>
                  {titleCase(user.role)}
                </Badge>
                {adminRoleLabel ? <Badge tone="info">{adminRoleLabel}</Badge> : null}
                <StatusBadge status={user.status} />
                <StatusBadge
                  status={user.kycStatus}
                  label={`KYC: ${
                    KYC_STATUS_LABELS[user.kycStatus as keyof typeof KYC_STATUS_LABELS] ??
                    titleCase(user.kycStatus)
                  }`}
                />
              </div>
            </div>
          </div>

          <dl className="grid gap-3 rounded-2xl border border-outline-variant bg-surface-container-low p-4 sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                  {fact.label}
                </dt>
                <dd className="mt-0.5 truncate text-sm font-medium">{fact.value}</dd>
              </div>
            ))}
          </dl>

          <div>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
              Account activity
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {activity.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-outline-variant bg-surface px-3 py-2.5"
                >
                  <p className="font-display text-xl leading-none">{item.value}</p>
                  <p className="mt-1 text-[0.62rem] text-secondary">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-[0.7rem] leading-relaxed text-secondary">
            <Lock className="mt-px size-3.5 shrink-0" />
            <span>
              Support views are read-only. Suspending, reinstating or resetting an account requires
              Super Admin support permissions and is written to the audit trail.
            </span>
          </p>
        </div>
      </Modal>
    </>
  );
}
