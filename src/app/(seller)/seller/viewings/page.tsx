import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Mail, Phone } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { ViewingResponseForm } from "@/components/forms/viewing-response-form";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/server/auth/dal";
import { getSellerViewings } from "@/server/queries/seller";
import { VIEWING_STATUS_LABELS, VIEWING_TYPE_LABELS } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "Viewings" };
export const dynamic = "force-dynamic";

export default async function SellerViewingsPage() {
  const user = await requireRole("SELLER");
  const viewings = await getSellerViewings(user.id);

  const pending = viewings.filter((viewing) => viewing.status === "PENDING").length;
  const confirmed = viewings.filter((viewing) => viewing.status === "CONFIRMED").length;
  const completed = viewings.filter((viewing) => viewing.status === "COMPLETED").length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Tour schedule
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Viewings</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Confirm, reschedule or close private tours. Buyers are notified automatically when you
            respond.
          </p>
        </div>
        <Button href="/seller/listings" variant="ghost" size="sm">
          Manage listings
        </Button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Awaiting confirmation"
          value={pending}
          icon="calendar"
          tone={pending > 0 ? "warning" : "neutral"}
          hint="New tour requests that need your decision."
        />
        <StatCard
          label="Confirmed tours"
          value={confirmed}
          icon="shield"
          tone="success"
          hint="Upcoming viewings locked in with buyers."
        />
        <StatCard
          label="Completed"
          value={completed}
          icon="heart"
          hint="Tours that have already taken place."
        />
        <StatCard
          label="Total requests"
          value={viewings.length}
          icon="chart"
          hint="All viewing activity across your portfolio."
        />
      </section>

      {viewings.length === 0 ? (
        <Card>
          <EmptyState
            title="No viewing requests yet"
            description="Buyer tour requests will appear here once your listings attract interest."
            action={
              <Button href="/seller/listings" size="sm">
                Review your listings
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {viewings.map((viewing) => (
            <Card key={viewing.id} className="flex flex-col">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <Link
                    href={`/properties/${viewing.listing.id}`}
                    className="block truncate text-sm font-semibold hover:text-tertiary"
                  >
                    {viewing.listing.title}
                  </Link>
                  <p className="mt-0.5 text-[0.68rem] text-secondary">
                    {viewing.buyer.name} ·{" "}
                    {VIEWING_TYPE_LABELS[viewing.type as keyof typeof VIEWING_TYPE_LABELS] ??
                      viewing.type}
                  </p>
                </div>
                <StatusBadge
                  status={viewing.status}
                  label={
                    VIEWING_STATUS_LABELS[
                      viewing.status as keyof typeof VIEWING_STATUS_LABELS
                    ] ?? viewing.status
                  }
                />
              </div>

              <CardBody className="flex flex-1 flex-col gap-3">
                <div className="flex items-center gap-3 rounded-2xl bg-surface-container-low px-4 py-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tertiary-light text-tertiary">
                    <CalendarDays className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{formatDate(viewing.date)}</p>
                    <p className="text-[0.7rem] text-secondary">{formatTime(viewing.time)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.72rem] text-secondary">
                  <a
                    href={`mailto:${viewing.buyer.email}`}
                    className="inline-flex items-center gap-1.5 hover:text-primary"
                  >
                    <Mail className="size-3.5" />
                    {viewing.buyer.email}
                  </a>
                  {viewing.buyer.phone ? (
                    <a
                      href={`tel:${viewing.buyer.phone}`}
                      className="inline-flex items-center gap-1.5 hover:text-primary"
                    >
                      <Phone className="size-3.5" />
                      {viewing.buyer.phone}
                    </a>
                  ) : null}
                </div>

                {viewing.notes ? (
                  <p className="whitespace-pre-line rounded-xl border border-outline-variant bg-surface px-3.5 py-2.5 text-[0.78rem] leading-relaxed text-secondary">
                    {viewing.notes}
                  </p>
                ) : null}

                <ViewingResponseForm viewingId={viewing.id} status={viewing.status} />
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
