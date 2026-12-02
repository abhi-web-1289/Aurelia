export const PAGE_SIZE = 9;

export const LISTING_TYPES = [
  "Apartment",
  "Penthouse",
  "Villa",
  "Townhouse",
  "Duplex",
  "Estate",
  "Commercial",
] as const;

export const LISTING_PURPOSES = {
  SALE: "For sale",
  RENT: "For rent",
  NEW: "New development",
} as const;

export const MODERATION_LABELS = {
  DRAFT: "Draft",
  PENDING: "Pending review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CHANGES_REQUESTED: "Changes requested",
} as const;

export const VIEWING_STATUS_LABELS = {
  PENDING: "Pending confirmation",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  DECLINED: "Declined",
} as const;

export const VIEWING_TYPE_LABELS = {
  IN_PERSON: "In-person private tour",
  VIRTUAL: "Virtual walkthrough",
} as const;

export const OFFER_STATUS_LABELS = {
  PENDING: "In review with seller",
  COUNTERED: "Counter-offered",
  ACCEPTED: "Accepted",
  REJECTED: "Declined",
  WITHDRAWN: "Withdrawn",
  EXPIRED: "Expired",
} as const;

export const OFFER_KIND_LABELS = {
  PURCHASE: "Purchase offer",
  LEASE: "Lease application",
} as const;

export const INQUIRY_STATUS_LABELS = {
  NEW: "New",
  IN_REVIEW: "In review",
  REPLIED: "Replied",
  CLOSED: "Closed",
} as const;

export const KYC_STATUS_LABELS = {
  NOT_SUBMITTED: "Not submitted",
  PENDING: "Pending review",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
} as const;

export const REPORT_STATUS_LABELS = {
  OPEN: "Open",
  UNDER_INVESTIGATION: "Under investigation",
  RESOLVED: "Resolved",
  DISMISSED: "Dismissed",
} as const;

export const PAYMENT_STATUS_LABELS = {
  PENDING: "Pending",
  SUCCEEDED: "Succeeded",
  HELD: "Held in escrow",
  REFUNDED: "Refunded",
  FAILED: "Failed",
} as const;

export const DISPUTE_STATUS_LABELS = {
  OPEN: "Open",
  UNDER_REVIEW: "Under review",
  RESOLVED: "Resolved",
  DISMISSED: "Dismissed",
} as const;

export const BROADCAST_AUDIENCE_LABELS = {
  ALL: "Everyone",
  BUYER: "Buyers & renters",
  SELLER: "Sellers & developers",
  ADMIN: "Administrators",
} as const;

export const ADMIN_ROLE_LABELS = {
  SUPER_ADMIN: "Super Admin",
  MODERATOR: "Moderator",
  VERIFICATION_OFFICER: "Verification Officer",
  SUPPORT_AGENT: "Support Agent",
  FINANCE_ADMIN: "Finance Admin",
  CONTENT_MANAGER: "Content Manager",
  READONLY_ANALYST: "Read-only Analyst",
} as const;

export type StatusTone = "neutral" | "success" | "warning" | "danger" | "info";

export function statusTone(status: string): StatusTone {
  switch (status.toUpperCase()) {
    case "APPROVED":
    case "VERIFIED":
    case "ACCEPTED":
    case "CONFIRMED":
    case "COMPLETED":
    case "RESOLVED":
    case "SUCCEEDED":
    case "PUBLISHED":
    case "REPLIED":
    case "ACTIVE":
      return "success";
    case "PENDING":
    case "NEW":
    case "DRAFT":
    case "IN_REVIEW":
    case "UNDER_INVESTIGATION":
    case "UNDER_REVIEW":
    case "HELD":
    case "CHANGES_REQUESTED":
      return "warning";
    case "REJECTED":
    case "DECLINED":
    case "SUSPENDED":
    case "FAILED":
    case "CANCELLED":
      return "danger";
    case "COUNTERED":
    case "WITHDRAWN":
    case "EXPIRED":
    case "ARCHIVED":
    case "CLOSED":
    case "DISMISSED":
      return "neutral";
    case "REFUNDED":
      return "info";
    default:
      return "neutral";
  }
}
