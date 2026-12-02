import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Megaphone, ShieldCheck } from "lucide-react";
import { BroadcastForm } from "@/components/forms/broadcast-form";
import { StatCard } from "@/components/dashboard/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField, Input } from "@/components/ui/form-field";
import { requireAdminPermission } from "@/server/auth/dal";
import { getBroadcasts } from "@/server/queries/admin";
import { BROADCAST_AUDIENCE_LABELS } from "@/lib/constants";
import { formatDateTimeBD, timeAgo, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Communications" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const AUDIENCE_TABS = [
  { value: "ALL", label: "All broadcasts" },
  { value: "EVERYONE", label: "Everyone" },
  { value: "BUYER", label: "Buyers" },
  { value: "SELLER", label: "Sellers" },
  { value: "ADMIN", label: "Admins" },
] as const;

type AudienceValue = (typeof AUDIENCE_TABS)[number]["value"];

const QUERY_LIMIT = 120;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function audienceLabel(audience: string): string {
  return (
    BROADCAST_AUDIENCE_LABELS[
      audience as keyof typeof BROADCAST_AUDIENCE_LABELS
    ] ?? titleCase(audience)
  );
}

function matchesAudience(audience: string, filter: AudienceValue): boolean {
  if (filter === "ALL") return true;
  if (filter === "EVERYONE") return audience === "ALL";
  return audience === filter;
}

function sentWithinDays(value: string, days: number): boolean {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return Date.now() - date.getTime() <= days * 24 * 60 * 60 * 1000;
}

export default async function CommunicationsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdminPermission("send_broadcasts");

  const raw = await searchParams;
  const requested = first(raw.audience)?.toUpperCase();
  const audience: AudienceValue = AUDIENCE_TABS.some((tab) => tab.value === requested)
    ? (requested as AudienceValue)
    : "ALL";
  const query = first(raw.q)?.trim().slice(0, QUERY_LIMIT) || undefined;

  const allBroadcasts = await getBroadcasts();

  const counts: Record<AudienceValue, number> = {
    ALL: allBroadcasts.length,
    EVERYONE: allBroadcasts.filter((broadcast) => broadcast.audience === "ALL").length,
    BUYER: allBroadcasts.filter((broadcast) => broadcast.audience === "BUYER").length,
    SELLER: allBroadcasts.filter((broadcast) => broadcast.audience === "SELLER").length,
    ADMIN: allBroadcasts.filter((broadcast) => broadcast.audience === "ADMIN").length,
  };

  const lastSevenDays = allBroadcasts.filter((broadcast) =>
    sentWithinDays(broadcast.sentAt, 7),
  ).length;
  const audiencesReached = new Set(allBroadcasts.map((broadcast) => broadcast.audience)).size;
  const latest = allBroadcasts[0] ?? null;

  const needle = query?.toLowerCase();
  const matching = needle
    ? allBroadcasts.filter((broadcast) =>
        [
          broadcast.subject,
          broadcast.body,
          broadcast.sentBy,
          audienceLabel(broadcast.audience),
        ].some((value) => value.toLowerCase().includes(needle)),
      )
    : allBroadcasts;
  const broadcasts = matching.filter((broadcast) =>
    matchesAudience(broadcast.audience, audience),
  );

  const audienceHref = (value: AudienceValue) => {
    const params = new URLSearchParams({ audience: value });
    if (query) params.set("q", query);
    return `/admin/communications?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Communications hub
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">
            Communications &amp; broadcasts
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Send in-app announcements to buyers, sellers or administrators and review the broadcast
            history. Each send creates notifications and is recorded in the append-only audit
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
            <strong>In-app only.</strong> No email is sent. Active accounts in the selected
            audience receive a notification instantly, up to 500 recipients per send. Timestamps use
            Bangladesh Standard Time (GMT+6).
          </span>
        </span>
      </Alert>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total broadcasts"
          value={counts.ALL}
          icon="message"
          hint="Announcements recorded in the communications ledger."
        />
        <StatCard
          label="Last 7 days"
          value={lastSevenDays}
          icon="calendar"
          tone={lastSevenDays > 0 ? "success" : "neutral"}
          hint="Broadcasts sent to at least one audience this week."
        />
        <StatCard
          label="Audiences reached"
          value={`${audiencesReached}/4`}
          icon="users"
          hint="Everyone, buyers, sellers and administrators."
        />
        <StatCard
          label="Latest send"
          value={latest ? timeAgo(latest.sentAt) : "—"}
          icon="inbox"
          tone={latest ? "gold" : "neutral"}
          hint={latest ? `Latest: ${latest.subject}` : "No broadcasts sent yet."}
        />
      </section>

      <Card>
        <form method="get" className="flex flex-wrap items-end gap-3 px-5 py-4 sm:px-6">
          <input type="hidden" name="audience" value={audience} />
          <FormField
            label="Search broadcasts"
            htmlFor="communications-q"
            className="min-w-[220px] flex-1"
          >
            <Input
              id="communications-q"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Subject, message, audience or sender"
            />
          </FormField>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm">
              Apply
            </Button>
            {query ? (
              <Button href={audienceHref(audience)} variant="ghost" size="sm">
                Reset
              </Button>
            ) : null}
          </div>
        </form>
        <nav className="flex flex-wrap gap-2 border-t border-outline-variant px-5 py-3 sm:px-6">
          {AUDIENCE_TABS.map((tab) => {
            const active = tab.value === audience;
            return (
              <Link
                key={tab.value}
                href={audienceHref(tab.value)}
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

      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader
            title="New broadcast"
            description="Compose an announcement for in-app delivery."
            action={
              <Badge tone="info">
                <Megaphone className="size-3" />
                In-app
              </Badge>
            }
          />
          <CardBody>
            <BroadcastForm />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Broadcast history"
            description={
              broadcasts.length > 0
                ? `Showing ${broadcasts.length} broadcast${
                    broadcasts.length === 1 ? "" : "s"
                  }${query || audience !== "ALL" ? " matching the current filters" : ""}, newest first.`
                : "Newest first."
            }
            action={<Badge tone="neutral">{broadcasts.length} shown</Badge>}
          />

          {broadcasts.length === 0 ? (
            <EmptyState
              title="No broadcasts found"
              description={
                query || audience !== "ALL"
                  ? "No broadcasts match the current search and audience filter."
                  : "Announcements sent from this workspace will appear here."
              }
              action={
                query || audience !== "ALL" ? (
                  <Button href="/admin/communications" size="sm">
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul className="divide-y divide-outline-variant">
              {broadcasts.map((broadcast) => (
                <li key={broadcast.id} className="px-5 py-4 sm:px-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      tone={broadcast.audience === "ALL" ? "info" : "neutral"}
                      className="whitespace-nowrap"
                    >
                      {audienceLabel(broadcast.audience)}
                    </Badge>
                    <span className="text-[0.64rem] text-secondary">
                      {formatDateTimeBD(broadcast.sentAt)} &middot; {timeAgo(broadcast.sentAt)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base leading-tight">{broadcast.subject}</h3>
                  <p className="mt-1 line-clamp-5 whitespace-pre-line text-[0.76rem] leading-relaxed text-secondary">
                    {broadcast.body}
                  </p>
                  <p className="mt-2 text-[0.62rem] text-secondary">
                    Sent by {broadcast.sentBy}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
