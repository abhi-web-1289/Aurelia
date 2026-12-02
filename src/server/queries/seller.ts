import "server-only";
import { db } from "@/server/db";
import { toNumber } from "@/lib/format";

export async function getSellerDashboard(sellerId: string) {
  const [
    listingStats,
    views,
    inquiryCount,
    offerCount,
    viewingCount,
    recentInquiries,
    recentOffers,
    pendingOffers,
    recentViewings,
    topListings,
    portfolioValue,
    kyc,
  ] = await Promise.all([
      db.listing.groupBy({
        by: ["moderationStatus"],
        where: { sellerId },
        _count: { _all: true },
      }),
      db.listing.aggregate({ where: { sellerId }, _sum: { viewsCount: true } }),
      db.inquiry.count({
        where: { listing: { sellerId }, status: { in: ["NEW", "IN_REVIEW"] } },
      }),
      db.offer.count({
        where: { listing: { sellerId }, status: { in: ["PENDING", "COUNTERED"] } },
      }),
      db.viewing.count({
        where: { listing: { sellerId }, status: "PENDING" },
      }),
      db.inquiry.findMany({
        where: { listing: { sellerId } },
        include: { listing: { select: { title: true } }, buyer: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
      db.offer.findMany({
        where: { listing: { sellerId } },
        include: {
          listing: { select: { title: true } },
          buyer: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
      db.offer.findMany({
        where: {
          listing: { sellerId },
          status: { in: ["PENDING", "COUNTERED"] },
        },
        include: {
          listing: { select: { id: true, title: true } },
          buyer: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
      db.viewing.findMany({
        where: { listing: { sellerId } },
        include: {
          listing: { select: { title: true } },
          buyer: { select: { name: true } },
        },
        orderBy: { date: "asc" },
        take: 4,
      }),
      db.listing.findMany({
        where: { sellerId },
        select: { id: true, title: true, viewsCount: true, moderationStatus: true, price: true },
        orderBy: { viewsCount: "desc" },
        take: 4,
      }),
      db.listing.aggregate({
        where: { sellerId, moderationStatus: "APPROVED" },
        _sum: { price: true },
      }),
      db.kycSubmission.findFirst({
        where: { userId: sellerId },
        orderBy: { createdAt: "desc" },
        include: { documents: true },
      }),
    ]);

  const countFor = (status: string) =>
    listingStats.find((item) => item.moderationStatus === status)?._count._all ?? 0;

  return {
    totalListings: listingStats.reduce((sum, item) => sum + item._count._all, 0),
    approved: countFor("APPROVED"),
    pending: countFor("PENDING") + countFor("CHANGES_REQUESTED"),
    rejected: countFor("REJECTED"),
    totalViews: views._sum.viewsCount ?? 0,
    portfolioValue: toNumber(portfolioValue._sum.price),
    activeOfferValue: pendingOffers.reduce((sum, offer) => sum + toNumber(offer.amount), 0),
    inquiryCount,
    offerCount,
    viewingCount,
    recentInquiries: recentInquiries.map((inquiry) => ({
      id: inquiry.id,
      title: inquiry.listing.title,
      buyer: inquiry.buyer.name,
      message: inquiry.message,
      status: inquiry.status,
      createdAt: inquiry.createdAt.toISOString(),
    })),
    recentOffers: recentOffers.map((offer) => ({
      id: offer.id,
      title: offer.listing.title,
      buyer: offer.buyer.name,
      amount: toNumber(offer.amount),
      status: offer.status,
      createdAt: offer.createdAt.toISOString(),
    })),
    pendingOffers: pendingOffers.map((offer) => ({
      id: offer.id,
      listingId: offer.listing.id,
      title: offer.listing.title,
      buyer: offer.buyer.name,
      amount: toNumber(offer.amount),
      status: offer.status,
      createdAt: offer.createdAt.toISOString(),
    })),
    recentViewings: recentViewings.map((viewing) => ({
      id: viewing.id,
      title: viewing.listing.title,
      buyer: viewing.buyer.name,
      date: viewing.date.toISOString(),
      time: viewing.time,
      status: viewing.status,
    })),
    topListings: topListings.map((listing) => ({
      id: listing.id,
      title: listing.title,
      views: listing.viewsCount,
      status: listing.moderationStatus,
      price: toNumber(listing.price),
    })),
    kyc,
  };
}

export async function getSellerInquiries(sellerId: string) {
  const rows = await db.inquiry.findMany({
    where: { listing: { sellerId } },
    include: {
      listing: { select: { id: true, title: true } },
      buyer: { select: { id: true, name: true, email: true, profile: true } },
      replies: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((inquiry) => ({
    id: inquiry.id,
    message: inquiry.message,
    status: inquiry.status,
    createdAt: inquiry.createdAt.toISOString(),
    listing: inquiry.listing,
    buyer: {
      id: inquiry.buyer.id,
      name: inquiry.buyer.name,
      email: inquiry.buyer.email,
      phone: inquiry.buyer.profile?.phone ?? null,
      roleTitle: inquiry.buyer.profile?.roleTitle ?? null,
    },
    replies: inquiry.replies.map((reply) => ({
      id: reply.id,
      body: reply.body,
      createdAt: reply.createdAt.toISOString(),
    })),
  }));
}

export async function getSellerViewings(sellerId: string) {
  const rows = await db.viewing.findMany({
    where: { listing: { sellerId } },
    include: {
      listing: { select: { id: true, title: true } },
      buyer: { select: { id: true, name: true, email: true, profile: true } },
    },
    orderBy: [{ date: "asc" }, { time: "asc" }],
  });

  return rows.map((viewing) => ({
    id: viewing.id,
    date: viewing.date.toISOString(),
    time: viewing.time,
    type: viewing.type,
    status: viewing.status,
    notes: viewing.notes,
    listing: viewing.listing,
    buyer: {
      id: viewing.buyer.id,
      name: viewing.buyer.name,
      email: viewing.buyer.email,
      phone: viewing.buyer.profile?.phone ?? null,
    },
  }));
}

export async function getSellerOffers(sellerId: string) {
  const rows = await db.offer.findMany({
    where: { listing: { sellerId } },
    include: {
      listing: { select: { id: true, title: true, price: true } },
      buyer: { select: { id: true, name: true, email: true, profile: true } },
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
      price: toNumber(offer.listing.price),
    },
    buyer: {
      id: offer.buyer.id,
      name: offer.buyer.name,
      email: offer.buyer.email,
      phone: offer.buyer.profile?.phone ?? null,
      roleTitle: offer.buyer.profile?.roleTitle ?? null,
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

export async function getSellerKyc(userId: string) {
  return db.kycSubmission.findMany({
    where: { userId },
    include: { documents: true, reviewer: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getSellerProfile(userId: string) {
  return db.user.findUnique({ where: { id: userId }, include: { profile: true } });
}
