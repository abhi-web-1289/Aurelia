import { z } from "zod";
import { checkboxBoolean } from "@/lib/validation";

export const moderationSchema = z.object({
  listingId: z.string().min(1),
  decision: z.enum(["approve", "reject", "changes"]),
  reason: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const kycReviewSchema = z.object({
  submissionId: z.string().min(1),
  decision: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const userStatusSchema = z.object({
  userId: z.string().min(1),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
  reason: z.string().trim().max(500).optional().or(z.literal("")),
});

export const reportResolveSchema = z.object({
  reportId: z.string().min(1),
  status: z.enum(["RESOLVED", "DISMISSED", "UNDER_INVESTIGATION"]),
  resolution: z.string().trim().min(3, "Add a short resolution note.").max(1000),
});

export const refundSchema = z.object({
  paymentId: z.string().min(1),
  reason: z.string().trim().min(3, "Add a refund reason.").max(500),
});

export const neighborhoodSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Enter a neighborhood name.").max(120),
  region: z.string().trim().min(2, "Enter a region.").max(120),
  avgPrice: z
    .union([z.coerce.number().min(0), z.literal("")])
    .optional()
    .transform((value) => (value === "" || value === undefined ? null : value)),
  isFeatured: checkboxBoolean,
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

export const broadcastSchema = z.object({
  subject: z.string().trim().min(3, "Enter a subject.").max(160),
  body: z.string().trim().min(10, "Write at least 10 characters.").max(4000),
  audience: z.enum(["ALL", "BUYER", "SELLER", "ADMIN"]).default("ALL"),
});

export const settingsSchema = z.object({
  platformName: z.string().trim().min(2).max(160),
  defaultCurrency: z.string().trim().min(1).max(40),
  areaUnit: z.string().trim().min(1).max(40),
  timezone: z.string().trim().min(1).max(80),
  maintenanceMode: checkboxBoolean,
  kycMandatoryForSellers: checkboxBoolean,
  autoApproveVerifiedSellers: checkboxBoolean,
  freeListingsLimit: z.coerce.number().int().min(0).max(100),
  listingExpiryDays: z.coerce.number().int().min(1).max(3650),
  refundThreshold: z.coerce.number().min(0),
  watermarkKYCDocuments: checkboxBoolean,
  docAutoPurgeDays: z.coerce.number().int().min(1).max(3650),
  flags: z.string().optional().or(z.literal("")),
});

export const disputeResolveSchema = z.object({
  disputeId: z.string().min(1),
  status: z.enum(["RESOLVED", "DISMISSED", "UNDER_REVIEW"]),
  resolution: z.string().trim().min(3, "Add a resolution note.").max(1000),
});

export const resetLinkSchema = z.object({
  userId: z.string().min(1),
});
