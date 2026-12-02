import type { Metadata } from "next";
import { ArrowLeft, Headphones, KeyRound, ShieldCheck, TimerReset } from "lucide-react";
import { InvalidateSessionsForm } from "@/components/forms/invalidate-sessions-form";
import { SupportResetForm } from "@/components/forms/support-reset-form";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Input } from "@/components/ui/form-field";
import { TableWrap, Td, Th } from "@/components/ui/table";
import { requireAdminPermission } from "@/server/auth/dal";
import { getSupportUsers } from "@/server/queries/admin";
import type { StatusTone } from "@/lib/constants";
import { formatDateTimeBD, timeAgo, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Support Tools" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const QUERY_LIMIT = 120;
const RESULT_LIMIT = 50;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function roleTone(role: string): StatusTone {
  if (role === "ADMIN") return "info";
  if (role === "SELLER") return "warning";
  return "neutral";
}

export default async function SupportToolsPage({ searchParams }: { searchParams: SearchParams }) {
  const admin = await requireAdminPermission("support_actions");
  const raw = await searchParams;
  const query = first(raw.q)?.trim().slice(0, QUERY_LIMIT) || undefined;

  const users = await getSupportUsers(query);

  const activeSessions = users.reduce((total, account) => total + account.sessions, 0);
  const signedInAccounts = users.filter((account) => account.sessions > 0).length;
  const suspendedAccounts = users.filter((account) => account.status === "SUSPENDED").length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            People &amp; access · Support operations
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Support tools</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Find an account, issue a one-time password reset link, or revoke every active session.
            Support agents never see passwords, and every reset or revocation is written to the
            append-only audit trail.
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
            <strong>Handle reset links as secrets.</strong> A reset URL can be used once, expires
            after 24 hours, and is never emailed by the platform. Share it only with the account
            holder through a verified channel. Session revocation bumps the account&apos;s session
            version so copied tokens stop working immediately.
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Accounts in view"
          value={users.length}
          icon="users"
          hint={
            query
              ? `Matching “${query}”. Searches return up to ${RESULT_LIMIT} accounts.`
              : `Newest ${RESULT_LIMIT} accounts. Search by name or email to narrow the list.`
          }
        />
        <StatCard
          label="Active sessions"
          value={activeSessions}
          icon="shield"
          tone={activeSessions > 0 ? "warning" : "neutral"}
          hint={`${signedInAccounts} account${
            signedInAccounts === 1 ? "" : "s"
          } with at least one session on record.`}
        />
        <StatCard
          label="Signed-in accounts"
          value={signedInAccounts}
          icon="calendar"
          hint="Accounts that can be signed out everywhere from this page."
        />
        <StatCard
          label="Suspended"
          value={suspendedAccounts}
          icon="flag"
          tone={suspendedAccounts > 0 ? "danger" : "success"}
          hint="Suspended accounts cannot sign in even after resetting a password."
        />
      </section>

      <Card>
        <form method="get" className="flex flex-wrap items-end gap-3 px-5 py-4 sm:px-6">
          <FormField label="Search accounts" htmlFor="support-q" className="min-w-[220px] flex-1">
            <Input
              id="support-q"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Name or email address"
            />
          </FormField>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm">
              Search
            </Button>
            {query ? (
              <Button href="/admin/support" variant="ghost" size="sm">
                Reset
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader
          title="Account support actions"
          description={
            users.length > 0
              ? `${users.length} account${users.length === 1 ? "" : "s"} shown. Times use Bangladesh Standard Time (GMT+6).`
              : "Search by name or email to find an account."
          }
          action={
            <Badge tone="info">
              <Headphones className="size-3" />
              Support Agent access
            </Badge>
          }
        />

        {users.length === 0 ? (
          <EmptyState
            title="No accounts found"
            description={
              query
                ? `No buyer, seller or staff account matches “${query}”. Try an email address or a shorter name.`
                : "Accounts will appear here once users register."
            }
            action={
              query ? (
                <Button href="/admin/support" size="sm">
                  Clear search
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
                  <Th>Role &amp; status</Th>
                  <Th>Security</Th>
                  <Th className="whitespace-nowrap">Joined (BST)</Th>
                  <Th className="text-right">Support actions</Th>
                </tr>
              </thead>
              <tbody>
                {users.map((account) => {
                  const isSelf = account.id === admin.id;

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
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge tone={roleTone(account.role)}>{titleCase(account.role)}</Badge>
                          <StatusBadge status={account.status} />
                        </div>
                      </Td>
                      <Td>
                        <div className="flex max-w-[15rem] flex-wrap gap-x-3 gap-y-1 text-[0.68rem] text-secondary">
                          <span>
                            <strong className="text-on-surface">{account.sessions}</strong> active
                            session{account.sessions === 1 ? "" : "s"}
                          </span>
                          <span>
                            session v<span className="font-mono">{account.sessionVersion}</span>
                          </span>
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-[0.64rem] text-secondary">
                          <TimerReset className="size-3" />
                          Reset links expire after 24h
                        </p>
                      </Td>
                      <Td className="whitespace-nowrap">
                        <p className="text-[0.74rem] font-medium">
                          {formatDateTimeBD(account.createdAt)}
                        </p>
                        <p className="mt-0.5 text-[0.64rem] text-secondary">
                          {timeAgo(account.createdAt)}
                        </p>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <SupportResetForm
                            userId={account.id}
                            userName={account.name}
                            status={account.status}
                          />
                          <InvalidateSessionsForm
                            userId={account.id}
                            userName={account.name}
                            sessions={account.sessions}
                            sessionVersion={account.sessionVersion}
                            isSelf={isSelf}
                          />
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-[0.68rem] text-secondary sm:px-6">
              <span className="inline-flex items-center gap-1.5">
                <KeyRound className="size-3" />
                Reset links are shown once in the confirmation dialog.
              </span>
              <span>Showing up to {RESULT_LIMIT} accounts per search.</span>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
