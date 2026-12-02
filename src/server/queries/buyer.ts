import "server-only";
import { db } from "@/server/db";
import { getRecommendedListings } from "@/server/queries/listings";
import { toNumber } from "@/lib/format";

export async function getBuyerDashboard(userId: string) {
  const now = new Date();

  const [
    savedCount,
    upcomingViewings,
    upcomingViewingCount,
    activeOffers,
    activeOfferCount,
    unreadMessages,
    recommended,
  ] = await Promise.all([
    db.savedListing.count({ where: { userId } }),
    db.viewing.findMany({
      where: {
        buyerId: userId,
        date: { gte: now },
        status: { in: ["PENDING", "CONFIRMED"] },
      },
      include: { listing: { include: { neighborhood: true } } },
      orderBy: [{ date: "asc" }, { time: "asc" }],
      take: 4,
    }),
    db.viewing.count({
      where: {
        buyerId: userId,
        date: { gte: now },
        status: { in: ["PENDING", "CONFIRMED"] },
      },
    }),
    db.offer.findMany({
      where: { buyerId: userId, status: { in: ["PENDING", "COUNTERED", "ACCEPTED"] } },
      include: { listing: { include: { neighborhood: true } } },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    db.offer.count({
      where: { buyerId: userId, status: { in: ["PENDING", "COUNTERED"] } },
    }),
    db.message.count({
      where: {
        readAt: null,
        senderId: { not: userId },
        conversation: { buyerId: userId },
      },
    }),
    getRecommendedListings(userId, 3),
  ]);

  return {
    savedCount,
    unreadMessages,
    activeOfferCount,
    upcomingViewingCount,
    upcomingViewings: upcomingViewings.map((viewing) => ({
      id: viewing.id,
      listingId: viewing.listing.id,
      title: viewing.listing.title,
      location: viewing.listing.neighborhood
        ? `${viewing.listing.neighborhood.name}, ${viewing.listing.neighborhood.region}`
        : "Bangladesh",
      date: viewing.date.toISOString(),
      time: viewing.time,
      type: viewing.type,
      status: viewing.status,
    })),
    activeOffers: activeOffers.map((offer) => ({
      id: offer.id,
      listingId: offer.listing.id,
      title: offer.listing.title,
      location: offer.listing.neighborhood
        ? `${offer.listing.neighborhood.name}, ${offer.listing.neighborhood.region}`
        : "Bangladesh",
      amount: toNumber(offer.amount),
      kind: offer.kind,
      status: offer.status,
      createdAt: offer.createdAt.toISOString(),
    })),
    recommended,
  };
}

export async function getBuyerOffers(userId: string) {
  const rows = await db.offer.findMany({
    where: { buyerId: userId },
    include: {
      listing: { include: { neighborhood: true, images: { take: 1, orderBy: { sortOrder: "asc" } } } },
      events: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((offer) => ({
    id: offer.id,
    kind: offer.kind,
    amount: toNumber(offer.amount),
    deposit: offer.deposit ? toNumber(offer.deposit) : null,
    contingencyDays: offer.contingencyDays,
    closingTimeline: offer.closingTimeline,
    notes: offer.notes,
    status: offer.status,
    createdAt: offer.createdAt.toISOString(),
    listing: {
      id: offer.listing.id,
      title: offer.listing.title,
      location: offer.listing.neighborhood
        ? `${offer.listing.neighborhood.name}, ${offer.listing.neighborhood.region}`
        : "Bangladesh",
      price: toNumber(offer.listing.price),
      imageUrl:
        offer.listing.images[0]?.url ??
        (offer.listing.images[0]?.fileId ? `/files/${offer.listing.images[0].fileId}` : null),
    },
    events: offer.events.map((event) => ({
      id: event.id,
      type: event.type,
      amount: event.amount ? toNumber(event.amount) : null,
      note: event.note,
      createdAt: event.createdAt.toISOString(),
    })),
  }));
}

export async function getBuyerViewings(userId: string) {
  const rows = await db.viewing.findMany({
    where: { buyerId: userId },
    include: { listing: { include: { neighborhood: true } } },
    orderBy: [{ date: "desc" }, { time: "desc" }],
  });

  return rows.map((viewing) => ({
    id: viewing.id,
    date: viewing.date.toISOString(),
    time: viewing.time,
    type: viewing.type,
    status: viewing.status,
    notes: viewing.notes,
    listing: {
      id: viewing.listing.id,
      title: viewing.listing.title,
      location: viewing.listing.neighborhood
        ? `${viewing.listing.neighborhood.name}, ${viewing.listing.neighborhood.region}`
        : "Bangladesh",
    },
  }));
}

export async function getBuyerProfile(userId: string) {
  return db.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
}

export type BuyerListingOption = {
  value: string;
  label: string;
  price: number;
  purpose: string;
};

export async function getBuyerListingOptions(): Promise<BuyerListingOption[]> {
  const rows = await db.listing.findMany({
    where: { moderationStatus: "APPROVED" },
    select: { id: true, title: true, price: true, purpose: true },
    orderBy: { title: "asc" },
  });

  return rows.map((row) => ({
    value: row.id,
    label: row.title,
    price: toNumber(row.price),
    purpose: row.purpose,
  }));
}
