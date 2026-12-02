import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { ViewingForm } from "@/components/forms/viewing-form";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TableWrap, Td, Th } from "@/components/ui/table";
import { requireRole } from "@/server/auth/dal";
import { cancelViewingAction } from "@/server/actions/viewings";
import { getBuyerListingOptions, getBuyerViewings } from "@/server/queries/buyer";
import { VIEWING_STATUS_LABELS, VIEWING_TYPE_LABELS } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "Viewings & Tours" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ listingId?: string }>;

export default async function BuyerViewingsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole("BUYER");
  const params = await searchParams;
  const [viewings, listings] = await Promise.all([
    getBuyerViewings(user.id),
    getBuyerListingOptions(),
  ]);

  const initialListingId = listings.some((listing) => listing.value === params.listingId)
    ? params.listingId
    : undefined;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-tertiary">
            Scheduled itinerary
          </p>
          <h1 className="mt-2 text-3xl leading-tight sm:text-4xl">Viewings &amp; tours</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-secondary">
            Request private in-person or virtual tours, and track every scheduled visit in one
            place.
          </p>
        </div>
        <Button href="#book" variant="gold" size="sm">
          <CalendarDays className="size-3.5" />
          Request a tour
        </Button>
      </header>

      <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
        <div id="book" className="scroll-mt-24 self-start">
          <Card>
            <CardHeader
              title="Book a private tour"
              description="Choose a residence, date and time. Your advisor will confirm the slot."
            />
            <CardBody>
              {listings.length === 0 ? (
                <p className="text-sm text-secondary">
                  No approved residences are available to tour right now.
                </p>
              ) : (
                <ViewingForm listings={listings} initialListingId={initialListingId} />
              )}
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader
            title="Your viewings"
            description={`${viewings.length} ${viewings.length === 1 ? "tour" : "tours"} on record.`}
          />
          {viewings.length === 0 ? (
            <EmptyState
              title="No tours scheduled"
              description="Complete the booking form to request your first private viewing."
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Residence</Th>
                  <Th>Schedule</Th>
                  <Th>Type</Th>
                  <Th>Status</Th>
                  <Th>Notes</Th>
                  <Th>Action</Th>
                </tr>
              </thead>
              <tbody>
                {viewings.map((viewing) => {
                  const cancellable = ["PENDING", "CONFIRMED"].includes(viewing.status);
                  return (
                    <tr key={viewing.id}>
                      <Td>
                        <p className="font-semibold text-primary">{viewing.listing.title}</p>
                        <p className="mt-0.5 text-[0.7rem] text-secondary">
                          {viewing.listing.location}
                        </p>
                      </Td>
                      <Td>
                        <p className="font-medium">{formatDate(viewing.date)}</p>
                        <p className="mt-0.5 text-[0.7rem] text-secondary">
                          {formatTime(viewing.time)}
                        </p>
                      </Td>
                      <Td className="text-[0.8rem]">
                        {VIEWING_TYPE_LABELS[viewing.type as keyof typeof VIEWING_TYPE_LABELS] ??
                          viewing.type}
                      </Td>
                      <Td>
                        <StatusBadge
                          status={viewing.status}
                          label={
                            VIEWING_STATUS_LABELS[
                              viewing.status as keyof typeof VIEWING_STATUS_LABELS
                            ] ?? viewing.status
                          }
                        />
                      </Td>
                      <Td className="max-w-[240px] text-[0.78rem] text-secondary">
                        {viewing.notes || "Standard concierge check-in"}
                      </Td>
                      <Td>
                        {cancellable ? (
                          <form action={cancelViewingAction}>
                            <input type="hidden" name="viewingId" value={viewing.id} />
                            <Button type="submit" variant="ghost" size="sm">
                              Cancel
                            </Button>
                          </form>
                        ) : (
                          <span className="text-[0.72rem] text-secondary">—</span>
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
    </div>
  );
}
