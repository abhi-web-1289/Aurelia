import type { Metadata } from "next";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { UserReadonlyView } from "@/components/admin/user-readonly-view";
import { UserStatusForm } from "@/components/forms/user-status-form";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Input, Select } from "@/components/ui/form-field";
import { Pagination } from "@/components/ui/pagination";
import { TableWrap, Td, Th } from "@/components/ui/table";
import { requireAdminPermission } from "@/server/auth/dal";
import { can } from "@/server/auth/permissions";
import { getUsersOverview, getUsersRegistry } from "@/server/queries/admin";
import {
  ADMIN_ROLE_LABELS,
  KYC_STATUS_LABELS,
  type StatusTone,
} from "@/lib/constants";
import { formatDate, timeAgo, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "User Registry" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PAGE_SIZE = 25;

const ROLE_OPTIONS = [
  { value: "ALL", label: "All roles" },
  { value: "BUYER", label: "Buyers / renters" },
  { value: "SELLER", label: "Sellers / developers" },
  { value: "ADMIN", label: "Administrators" },
] as const;

const STATUS_OPTIONS = [
  { value: "ALL", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "SUSPENDED", label: "Suspended" },
] as const;

type RoleFilter = (typeof ROLE_OPTIONS)[number]["value"];
type StatusFilter = (typeof STATUS_OPTIONS)[number]["value"];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function roleTone(role: string): StatusTone {
  if (role === "ADMIN") return "info";
  if (role === "SELLER") return "warning";
  return "neutral";
}

export default async function UsersPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireAdminPermission("view_users");
  const raw = await searchParams;

  const query = first(raw.q)?.trim() || undefined;
  const requestedRole = first(raw.role)?.toUpperCase();
  const role: RoleFilter = ROLE_OPTIONS.some((option) => option.value === requestedRole)
    ? (requestedRole as RoleFilter)
    : "ALL";
  const requestedStatus = first(raw.status)?.toUpperCase();
  const status: StatusFilter = STATUS_OPTIONS.some((option) => option.value === requestedStatus)
    ? (requestedStatus as StatusFilter)
    : "ALL";
  const requestedPage = Number(first(raw.page) ?? "1");
  const page = Number.isFinite(requestedPage) && requestedPage >= 1 ? Math.floor(requestedPage) : 1;

  const [registry, overview] = await Promise.all([
    getUsersRegistry({ q: query, role, status, page, pageSize: PAGE_SIZE }),
    getUsersOverview(),
  ]);

  const canSuspend = can(user.adminRole, "suspend_users");
  const hasFilters = Boolean(query) || role !== "ALL" || status !== "ALL";
  const start = registry.total === 0 ? 0 : (registry.page - 1) * PAGE_SIZE + 1;
  const end = Math.min(registry.total, registry.page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            People &amp; access registry
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Users &amp; accounts</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Search buyers, sellers and staff, inspect account activity through a logged read-only
            view, and manage suspensions. Personal data access and every status change are written
            to the append-only audit trail.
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
            <strong>Read-only by default.</strong> Support agents can search accounts and open a
            logged read-only summary. Only Super Admins can suspend or reinstate accounts, and a
            suspension immediately revokes every active session.
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered accounts"
          value={overview.total}
          icon="users"
          hint={`${overview.active} active · ${overview.admins} administrator${
            overview.admins === 1 ? "" : "s"
          } on the platform.`}
        />
        <StatCard
          label="Buyers & renters"
          value={overview.buyers}
          icon="heart"
          hint="Buyer-side accounts with saved homes, tours, offers and messages."
        />
        <StatCard
          label="Sellers & developers"
          value={overview.sellers}
          icon="building"
          hint={`${overview.pendingKyc} account${
            overview.pendingKyc === 1 ? "" : "s"
          } awaiting KYC verification.`}
        />
        <StatCard
          label="Suspended"
          value={overview.suspended}
          icon="flag"
          tone={overview.suspended > 0 ? "danger" : "success"}
          hint="Accounts barred from signing in until a Super Admin reinstates them."
        />
      </section>

      <Card>
        <form method="get" className="flex flex-wrap items-end gap-3 px-5 py-4 sm:px-6">
          <FormField label="Search accounts" htmlFor="users-q" className="min-w-[220px] flex-1">
            <Input
              id="users-q"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Name, email, phone or location"
            />
          </FormField>
          <FormField label="Role" htmlFor="users-role" className="min-w-[170px]">
            <Select id="users-role" name="role" defaultValue={role}>
              {ROLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Account status" htmlFor="users-status" className="min-w-[150px]">
            <Select id="users-status" name="status" defaultValue={status}>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm">
              Apply
            </Button>
            {hasFilters ? (
              <Button href="/admin/users" variant="ghost" size="sm">
                Reset
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader
          title="Account registry"
          description={
            registry.total > 0
              ? `Showing ${start}–${end} of ${registry.total} account${
                  registry.total === 1 ? "" : "s"
                }, newest first.`
              : "Newest first."
          }
          action={
            <Badge tone={canSuspend ? "info" : "neutral"}>
              <Lock className="size-3" />
              {canSuspend ? "Super Admin controls" : "Read-only access"}
            </Badge>
          }
        />

        {registry.rows.length === 0 ? (
          <EmptyState
            title="No accounts found"
            description={
              hasFilters
                ? "No users match the current search, role and status filters."
                : "Registered buyers, sellers and staff will appear here."
            }
            action={
              hasFilters ? (
                <Button href="/admin/users" size="sm">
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
                  <Th>Account</Th>
                  <Th>Role &amp; KYC</Th>
                  <Th>Activity</Th>
                  <Th className="whitespace-nowrap">Joined</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {registry.rows.map((account) => {
                  const isSelf = account.id === user.id;
                  const adminRoleLabel = account.adminRole
                    ? (ADMIN_ROLE_LABELS[
                        account.adminRole as keyof typeof ADMIN_ROLE_LABELS
                      ] ?? titleCase(account.adminRole))
                    : null;

                  return (
                    <tr key={account.id} className="align-top">
                      <Td>
                        <div className="flex items-start gap-3">
                          <Avatar name={account.name} size={38} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-[0.82rem] font-semibold">{account.name}</p>
                              {isSelf ? <Badge tone="info">You</Badge> : null}
                            </div>
                            <p className="truncate text-[0.7rem] text-secondary">{account.email}</p>
                            <p className="mt-0.5 truncate text-[0.66rem] text-secondary">
                              {account.phone ?? "No phone on file"}
                              {account.location ? ` · ${account.location}` : ""}
                            </p>
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge tone={roleTone(account.role)}>{titleCase(account.role)}</Badge>
                          {adminRoleLabel ? <Badge tone="info">{adminRoleLabel}</Badge> : null}
                        </div>
                        <p className="mt-1.5">
                          <StatusBadge
                            status={account.kycStatus}
                            label={
                              KYC_STATUS_LABELS[
                                account.kycStatus as keyof typeof KYC_STATUS_LABELS
                              ] ?? titleCase(account.kycStatus)
                            }
                          />
                        </p>
                      </Td>
                      <Td>
                        <div className="flex max-w-[15rem] flex-wrap gap-x-3 gap-y-1 text-[0.68rem] text-secondary">
                          <span>
                            <strong className="text-on-surface">{account.listings}</strong> listings
                          </span>
                          <span>
                            <strong className="text-on-surface">{account.offers}</strong> offers
                          </span>
                          <span>
                            <strong className="text-on-surface">{account.inquiries}</strong>{" "}
                            inquiries
                          </span>
                          <span>
                            <strong className="text-on-surface">{account.viewings}</strong> tours
                          </span>
                          <span>
                            <strong className="text-on-surface">{account.saved}</strong> saved
                          </span>
                          <span>
                            <strong className="text-on-surface">{account.sessions}</strong>{" "}
                            sessions
                          </span>
                        </div>
                      </Td>
                      <Td className="whitespace-nowrap">
                        <p className="text-[0.74rem] font-medium">{formatDate(account.createdAt)}</p>
                        <p className="mt-0.5 text-[0.64rem] text-secondary">
                          {timeAgo(account.createdAt)}
                        </p>
                      </Td>
                      <Td>
                        <StatusBadge status={account.status} />
                      </Td>
                      <Td>
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <UserReadonlyView user={account} />
                          <UserStatusForm
                            userId={account.id}
                            userName={account.name}
                            status={account.status}
                            canManage={canSuspend}
                            isSelf={isSelf}
                          />
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
            <div className="px-5 pb-5 sm:px-6">
              <Pagination
                page={registry.page}
                pages={registry.pages}
                basePath="/admin/users"
                params={{
                  q: query,
                  role: role !== "ALL" ? role : undefined,
                  status: status !== "ALL" ? status : undefined,
                }}
              />
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
