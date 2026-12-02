import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { InquiryReplyForm } from "@/components/forms/inquiry-reply-form";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/server/auth/dal";
import { getSellerInquiries } from "@/server/queries/seller";
import { INQUIRY_STATUS_LABELS } from "@/lib/constants";
import { formatDate, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Inquiries & Leads" };
export const dynamic = "force-dynamic";

export default async function SellerInquiriesPage() {
  const user = await requireRole("SELLER");
  const inquiries = await getSellerInquiries(user.id);

  const open = inquiries.filter((inquiry) => ["NEW", "IN_REVIEW"].includes(inquiry.status)).length;
  const replied = inquiries.filter((inquiry) => inquiry.status === "REPLIED").length;
  const closed = inquiries.filter((inquiry) => inquiry.status === "CLOSED").length;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Buyer conversations
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Inquiries &amp; leads</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Respond to questions about your residences, share availability and convert interest
            into private tours and offers.
          </p>
        </div>
        <Button href="/seller/listings" variant="ghost" size="sm">
          Manage listings
        </Button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open leads"
          value={open}
          icon="inbox"
          tone={open > 0 ? "warning" : "neutral"}
          hint="New or in-review inquiries awaiting a response."
        />
        <StatCard
          label="Replied"
          value={replied}
          icon="message"
          tone="success"
          hint="Conversations where you have sent a reply."
        />
        <StatCard
          label="Closed"
          value={closed}
          icon="file"
          hint="Leads resolved or no longer active."
        />
        <StatCard
          label="Total inquiries"
          value={inquiries.length}
          icon="chart"
          hint="All buyer questions across your portfolio."
        />
      </section>

      {inquiries.length === 0 ? (
        <Card>
          <EmptyState
            title="No buyer inquiries yet"
            description="Questions from buyers will appear here as soon as your listings go live."
            action={
              <Button href="/seller/listings" size="sm">
                Review your listings
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {inquiries.map((inquiry) => (
            <Card key={inquiry.id} className="flex flex-col">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant px-5 py-4 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={inquiry.buyer.name} size={42} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{inquiry.buyer.name}</p>
                    <p className="text-[0.68rem] text-secondary">
                      {inquiry.buyer.roleTitle ?? "Buyer"} · {timeAgo(inquiry.createdAt)}
                    </p>
                  </div>
                </div>
                <StatusBadge
                  status={inquiry.status}
                  label={
                    INQUIRY_STATUS_LABELS[
                      inquiry.status as keyof typeof INQUIRY_STATUS_LABELS
                    ] ?? inquiry.status
                  }
                />
              </div>

              <CardBody className="flex flex-1 flex-col gap-3">
                <Link
                  href={`/properties/${inquiry.listing.id}`}
                  className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-tertiary hover:text-primary"
                >
                  Re: {inquiry.listing.title}
                </Link>

                <p className="rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-[0.82rem] leading-relaxed text-secondary">
                  {inquiry.message}
                </p>

                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.72rem] text-secondary">
                  <a
                    href={`mailto:${inquiry.buyer.email}`}
                    className="inline-flex items-center gap-1.5 hover:text-primary"
                  >
                    <Mail className="size-3.5" />
                    {inquiry.buyer.email}
                  </a>
                  {inquiry.buyer.phone ? (
                    <a
                      href={`tel:${inquiry.buyer.phone}`}
                      className="inline-flex items-center gap-1.5 hover:text-primary"
                    >
                      <Phone className="size-3.5" />
                      {inquiry.buyer.phone}
                    </a>
                  ) : null}
                </div>

                {inquiry.replies.length > 0 ? (
                  <div className="space-y-2 border-t border-outline-variant/70 pt-3">
                    <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary">
                      Conversation history
                    </p>
                    {inquiry.replies.map((reply) => (
                      <div key={reply.id} className="rounded-xl bg-surface-container-low px-3.5 py-2.5">
                        <p className="text-[0.8rem] leading-relaxed">{reply.body}</p>
                        <p className="mt-1 text-[0.62rem] text-secondary">
                          You · {formatDate(reply.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : null}

                <InquiryReplyForm inquiryId={inquiry.id} />
              </CardBody>
            </Card>
          ))}
        </div>
      )}

    </div>
  );
}
