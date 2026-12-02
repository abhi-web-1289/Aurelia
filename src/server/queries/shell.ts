import "server-only";
import { db } from "@/server/db";
import { getUnreadMessageCount } from "@/server/queries/messages";
import { getNotifications, getUnreadNotificationCount } from "@/server/queries/notifications";
import type { SessionUser } from "@/lib/types";

async function getBadges(user: SessionUser): Promise<Record<string, number>> {
  if (user.role === "BUYER") {
    const [saved, offers] = await Promise.all([
      db.savedListing.count({ where: { userId: user.id } }),
      db.offer.count({
        where: { buyerId: user.id, status: { in: ["PENDING", "COUNTERED"] } },
      }),
    ]);
    return { "/buyer/favorites": saved, "/buyer/offers": offers };
  }

  if (user.role === "SELLER") {
    const [listings, inquiries, viewings, offers] = await Promise.all([
      db.listing.count({ where: { sellerId: user.id } }),
      db.inquiry.count({
        where: { listing: { sellerId: user.id }, status: { in: ["NEW", "IN_REVIEW"] } },
      }),
      db.viewing.count({ where: { listing: { sellerId: user.id }, status: "PENDING" } }),
      db.offer.count({
        where: { listing: { sellerId: user.id }, status: { in: ["PENDING", "COUNTERED"] } },
      }),
    ]);
    return {
      "/seller/listings": listings,
      "/seller/inquiries": inquiries,
      "/seller/viewings": viewings,
      "/seller/offers": offers,
    };
  }

  const [listings, kyc, reports] = await Promise.all([
    db.listing.count({ where: { moderationStatus: { in: ["PENDING", "CHANGES_REQUESTED"] } } }),
    db.kycSubmission.count({ where: { status: "PENDING" } }),
    db.report.count({ where: { status: { in: ["OPEN", "UNDER_INVESTIGATION"] } } }),
  ]);
  return {
    "/admin/moderation": listings,
    "/admin/kyc": kyc,
    "/admin/reports": reports,
  };
}

export async function getShellData(user: SessionUser) {
  const [notifications, unreadNotifications, unreadMessages, badges] = await Promise.all([
    getNotifications(user.id),
    getUnreadNotificationCount(user.id),
    getUnreadMessageCount(user.id),
    getBadges(user),
  ]);

  return { notifications, unreadNotifications, unreadMessages, badges };
}
