import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ReceiptText, ShieldCheck } from "lucide-react";
import { RefundPaymentForm } from "@/components/forms/refund-payment-form";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Input } from "@/components/ui/form-field";
import { TableWrap, Td, Th } from "@/components/ui/table";
import { requireAdminPermission } from "@/server/auth/dal";
import { can } from "@/server/auth/permissions";
import { getPayments, getSystemConfig } from "@/server/queries/admin";
import { PAYMENT_STATUS_LABELS } from "@/lib/constants";
import { formatBDT, formatDateTimeBD, timeAgo, titleCase, toNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Billing & Refunds" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const STATUS_TABS = [
  { value: "ALL", label: "All payments" },
  { value: "SUCCEEDED", label: "Succeeded" },
  { value: "HELD", label: "Held in escrow" },
  { value: "PENDING", label: "Pending" },
  { value: "REFUNDED", label: "Refunded" },
  { value: "FAILED", label: "Failed" },
] as const;

type StatusValue = (typeof STATUS_TABS)[number]["value"];

const QUERY_LIMIT = 120;
const REFUNDABLE_STATUSES = ["SUCCEEDED", "HELD"];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function paymentStatusLabel(status: string): string {
  return PAYMENT_STATUS_LABELS[status as keyof typeof PAYMENT_STATUS_LABELS] ?? titleCase(status);
}

export default async function BillingPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireAdminPermission("manage_finance");

  const raw = await searchParams;
  const requested = first(raw.status)?.toUpperCase();
  const status: StatusValue = STATUS_TABS.some((tab) => tab.value === requested)
    ? (requested as StatusValue)
    : "ALL";
  const query = first(raw.q)?.trim().slice(0, QUERY_LIMIT) || undefined;

  const [allPayments, config] = await Promise.all([getPayments(), getSystemConfig()]);
  const threshold = toNumber(config?.refundThreshold ?? 500_000);
  const canProcessRefunds = can(user.adminRole, "process_refunds");
  const isSuperAdmin = user.adminRole === "SUPER_ADMIN";

  const counts: Record<StatusValue, number> = {
    ALL: allPayments.length,
    SUCCEEDED: allPayments.filter((payment) => payment.status === "SUCCEEDED").length,
    HELD: allPayments.filter((payment) => payment.status === "HELD").length,
    PENDING: allPayments.filter((payment) => payment.status === "PENDING").length,
    REFUNDED: allPayments.filter((payment) => payment.status === "REFUNDED").length,
    FAILED: allPayments.filter((payment) => payment.status === "FAILED").length,
  };

  const captured = allPayments
    .filter((payment) => payment.status === "SUCCEEDED")
    .reduce((total, payment) => total + payment.amount, 0);
  const held = allPayments
    .filter((payment) => payment.status === "HELD")
    .reduce((total, payment) => total + payment.amount, 0);
  const refunded = allPayments.reduce(
    (total, payment) =>
      total + payment.refunds.reduce((sum, refund) => sum + refund.amount, 0),
    0,
  );
  const awaiting = allPayments.filter((payment) => payment.status === "PENDING").length;

  const needle = query?.toLowerCase();
  const matching = needle
    ? allPayments.filter((payment) =>
        [
          payment.description,
          payment.user,
          payment.email,
          payment.invoiceNumber ?? "",
          payment.gatewayRef ?? "",
          payment.currency,
          paymentStatusLabel(payment.status),
          ...payment.refunds.flatMap((refund) => [
            refund.reason,
            refund.processedBy,
          ]),
        ].some((value) => value.toLowerCase().includes(needle)),
      )
    : allPayments;
  const payments =
    status === "ALL" ? matching : matching.filter((payment) => payment.status === status);

  const statusHref = (value: StatusValue) => {
    const params = new URLSearchParams({ status: value });
    if (query) params.set("q", query);
    return `/admin/billing?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Finance &amp; manual ledger
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Billing &amp; refunds</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Reconcile captured payments, escrowed balances and refunds across the marketplace.
            Amounts are shown in Bangladeshi Taka and every refund is written to the append-only
            audit trail.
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
            <strong>Manual ledger.</strong> Refunds are processed against the recorded payment and
            notify the payer immediately. Refunds above {formatBDT(threshold)} require Super Admin
            approval. Timestamps use Bangladesh Standard Time (GMT+6).
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Captured volume"
          value={formatBDT(captured)}
          icon="card"
          tone="gold"
          hint={`${counts.SUCCEEDED} successful payment${
            counts.SUCCEEDED === 1 ? "" : "s"
          } recorded in the ledger.`}
        />
        <StatCard
          label="Held in escrow"
          value={formatBDT(held)}
          icon="shield"
          tone={held > 0 ? "warning" : "neutral"}
          hint={`${counts.HELD} payment${counts.HELD === 1 ? "" : "s"} awaiting release or settlement.`}
        />
        <StatCard
          label="Refunded to date"
          value={formatBDT(refunded)}
          icon="scale"
          tone={refunded > 0 ? "neutral" : "success"}
          hint={`${counts.REFUNDED} payment${
            counts.REFUNDED === 1 ? "" : "s"
          } fully refunded with a recorded reason.`}
        />
        <StatCard
          label="Pending payments"
          value={awaiting}
          icon="chart"
          tone={awaiting > 0 ? "warning" : "success"}
          hint={`${counts.FAILED} failed payment${
            counts.FAILED === 1 ? "" : "s"
          } across the full ledger.`}
        />
      </section>

      <Card>
        <form method="get" className="flex flex-wrap items-end gap-3 px-5 py-4 sm:px-6">
          <input type="hidden" name="status" value={status} />
          <FormField label="Search payments" htmlFor="billing-q" className="min-w-[220px] flex-1">
            <Input
              id="billing-q"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Payer, description, invoice, gateway reference or refund reason"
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

      <Card>
        <CardHeader
          title="Payment ledger"
          description={
            payments.length > 0
              ? `Showing ${payments.length} payment${payments.length === 1 ? "" : "s"}${
                  query || status !== "ALL" ? " matching the current filters" : ""
                }, newest first.`
              : "Newest first."
          }
          action={
            <Badge tone={canProcessRefunds ? "info" : "neutral"}>
              <ReceiptText className="size-3" />
              {canProcessRefunds ? "Refunds enabled" : "View-only ledger"}
            </Badge>
          }
        />

        {payments.length === 0 ? (
          <EmptyState
            title="No payments found"
            description={
              query || status !== "ALL"
                ? "No payments match the current search and status filter."
                : "Captured payments and refunds will appear here once the ledger has activity."
            }
            action={
              query || status !== "ALL" ? (
                <Button href="/admin/billing" size="sm">
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Payer</Th>
                <Th>Payment</Th>
                <Th className="whitespace-nowrap">Amount</Th>
                <Th>Status</Th>
                <Th className="whitespace-nowrap">Created</Th>
                <Th>Refund history</Th>
                <Th className="text-right">Action</Th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => {
                const refundable = REFUNDABLE_STATUSES.includes(payment.status);
                const requiresSuperAdmin = payment.amount > threshold && !isSuperAdmin;

                return (
                  <tr key={payment.id} className="align-top">
                    <Td>
                      <Link
                        href={`/admin/users?q=${encodeURIComponent(payment.email)}`}
                        className="text-[0.8rem] font-semibold underline-offset-4 hover:underline"
                      >
                        {payment.user}
                      </Link>
                      <p className="mt-0.5 truncate text-[0.68rem] text-secondary">
                        {payment.email}
                      </p>
                    </Td>
                    <Td>
                      <p className="max-w-[18rem] text-[0.8rem] font-medium">
                        {payment.description}
                      </p>
                      <p className="mt-0.5 text-[0.64rem] text-secondary">
                        Invoice {payment.invoiceNumber ?? "—"}
                      </p>
                      <p className="truncate font-mono text-[0.62rem] text-secondary">
                        {payment.gatewayRef ?? "No gateway reference"}
                      </p>
                    </Td>
                    <Td className="whitespace-nowrap">
                      <p className="font-display text-lg leading-none">
                        {formatBDT(payment.amount)}
                      </p>
                      <p className="mt-1 text-[0.62rem] uppercase tracking-[0.1em] text-secondary">
                        {payment.currency}
                      </p>
                    </Td>
                    <Td>
                      <StatusBadge
                        status={payment.status}
                        label={paymentStatusLabel(payment.status)}
                      />
                    </Td>
                    <Td className="whitespace-nowrap">
                      <p className="text-[0.72rem] font-medium">
                        {formatDateTimeBD(payment.createdAt)}
                      </p>
                      <p className="mt-0.5 text-[0.62rem] text-secondary">
                        {timeAgo(payment.createdAt)}
                      </p>
                    </Td>
                    <Td>
                      {payment.refunds.length > 0 ? (
                        <ul className="space-y-2">
                          {payment.refunds.map((refund) => (
                            <li key={refund.id} className="max-w-[16rem]">
                              <p className="text-[0.72rem] font-semibold">
                                {formatBDT(refund.amount)}
                              </p>
                              <p className="text-[0.66rem] leading-relaxed text-secondary">
                                {refund.reason}
                              </p>
                              <p className="text-[0.6rem] text-secondary">
                                {refund.processedBy} &middot; {formatDateTimeBD(refund.createdAt)}
                              </p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-[0.68rem] text-secondary">No refunds</span>
                      )}
                    </Td>
                    <Td className="text-right">
                      {refundable ? (
                        canProcessRefunds ? (
                          requiresSuperAdmin ? (
                            <Badge tone="warning" className="whitespace-nowrap">
                              Super Admin approval
                            </Badge>
                          ) : (
                            <RefundPaymentForm
                              paymentId={payment.id}
                              paymentLabel={payment.description}
                              amount={payment.amount}
                              status={paymentStatusLabel(payment.status)}
                            />
                          )
                        ) : (
                          <Badge tone="neutral" className="whitespace-nowrap">
                            View only
                          </Badge>
                        )
                      ) : (
                        <span className="text-[0.66rem] text-secondary">
                          {payment.status === "REFUNDED" ? "Already refunded" : "Not refundable"}
                        </span>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}
