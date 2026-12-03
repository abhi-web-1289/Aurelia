"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { getCurrentUser } from "@/server/auth/dal";
import { can, type AdminPermission } from "@/server/auth/permissions";
import { revokeAllSessions } from "@/server/auth/session";
import {
  broadcastSchema,
  disputeResolveSchema,
  kycReviewSchema,
  moderationSchema,
  neighborhoodSchema,
  refundSchema,
  reportResolveSchema,
  resetLinkSchema,
  settingsSchema,
  userStatusSchema,
} from "@/lib/validators/admin";
import { toFieldErrors } from "@/lib/validation";
import { notifyUser } from "@/server/notify";
import { writeAudit } from "@/server/audit";
import type { ActionState } from "@/lib/types";

type AdminCheck =
  | { ok: true; user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> }
  | { ok: false; message: string };

async function checkAdmin(permission: AdminPermission): Promise<AdminCheck> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return { ok: false, message: "Sign in with an administrator account." };
  }
  if (!can(user.adminRole, permission)) {
    return {
      ok: false,
      message: "Your admin role does not allow this action.",
    };
  }
  return { ok: true, user };
}

export async function moderateListingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const check = await checkAdmin("moderate_listings");
  if (!check.ok) return check;
  const admin = check.user;

  if (admin.adminRole === "VERIFICATION_OFFICER") {
    return {
      ok: false,
      message:
        "Separation of duties: verification officers cannot approve or reject listings.",
    };
  }

  const parsed = moderationSchema.safeParse({
    listingId: formData.get("listingId"),
    decision: formData.get("decision"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the moderation form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }
  if (parsed.data.decision !== "approve" && !parsed.data.reason) {
    return {
      ok: false,
      message: "Add a reason before requesting changes or rejecting a listing.",
      fieldErrors: { reason: ["A reason is required for this decision."] },
    };
  }

  const listing = await db.listing.findUnique({
    where: { id: parsed.data.listingId },
    include: { seller: { select: { id: true, name: true } } },
  });
  if (!listing) return { ok: false, message: "Listing not found." };

  const status =
    parsed.data.decision === "approve"
      ? "APPROVED"
      : parsed.data.decision === "reject"
        ? "REJECTED"
        : "CHANGES_REQUESTED";

  await db.$transaction([
    db.listing.update({
      where: { id: listing.id },
      data: {
        moderationStatus: status,
        rejectionReason:
          status === "APPROVED" ? null : parsed.data.reason || null,
      },
    }),
    db.moderationReview.create({
      data: {
        listingId: listing.id,
        reviewerId: admin.id,
        decision: status,
        reason: parsed.data.reason || null,
      },
    }),
  ]);

  await notifyUser(listing.sellerId, {
    type: `LISTING_${status}`,
    title:
      status === "APPROVED"
        ? "Listing approved"
        : status === "REJECTED"
          ? "Listing rejected"
          : "Changes requested",
    body:
      status === "APPROVED"
        ? `${listing.title} is now live on EstateX.`
        : `${listing.title} needs attention: ${parsed.data.reason || "see the moderation notes."}`,
    href: "/seller/listings",
  });

  await writeAudit({
    actorId: admin.id,
    action: `LISTING_${status}`,
    module: "Listing Moderation",
    target: listing.title,
    details: parsed.data.reason || `Listing ${listing.id} marked ${status}.`,
  });

  revalidatePath("/admin/moderation");
  revalidatePath("/admin");
  revalidatePath("/seller/listings");
  revalidatePath("/properties");
  revalidatePath(`/properties/${listing.id}`);
  return {
    ok: true,
    message:
      status === "APPROVED"
        ? "Listing approved."
        : status === "REJECTED"
          ? "Listing rejected."
          : "Changes requested.",
  };
}

export async function reviewKycAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const check = await checkAdmin("verify_kyc");
  if (!check.ok) return check;
  const admin = check.user;

  const parsed = kycReviewSchema.safeParse({
    submissionId: formData.get("submissionId"),
    decision: formData.get("decision"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the review form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  if (parsed.data.decision === "reject" && !parsed.data.reason) {
    return {
      ok: false,
      message: "Add a reviewer note explaining what the seller needs to fix.",
      fieldErrors: { reason: ["A reason is required for rejection."] },
    };
  }

  const submission = await db.kycSubmission.findUnique({
    where: { id: parsed.data.submissionId },
    include: { user: { select: { id: true, name: true } } },
  });
  if (!submission) return { ok: false, message: "Submission not found." };
  if (submission.status !== "PENDING") {
    return { ok: false, message: "This submission has already been reviewed." };
  }
  if (submission.userId === admin.id) {
    return {
      ok: false,
      message: "You cannot review your own verification submission.",
    };
  }

  const status = parsed.data.decision === "approve" ? "VERIFIED" : "REJECTED";

  await db.$transaction([
    db.kycSubmission.update({
      where: { id: submission.id },
      data: {
        status,
        reviewerId: admin.id,
        reviewedAt: new Date(),
        notes: parsed.data.reason
          ? `${submission.notes ? `${submission.notes} | ` : ""}Reviewer: ${parsed.data.reason}`
          : submission.notes,
      },
    }),
    db.user.update({
      where: { id: submission.userId },
      data: { kycStatus: status },
    }),
  ]);

  await notifyUser(submission.userId, {
    type: `KYC_${status}`,
    title:
      status === "VERIFIED" ? "Identity verified" : "Verification rejected",
    body:
      status === "VERIFIED"
        ? "Your identity and ownership documents have been verified."
        : `Your verification needs attention: ${parsed.data.reason || "contact support."}`,
    href: "/seller/verification",
  });

  await writeAudit({
    actorId: admin.id,
    action: `KYC_${status}`,
    module: "KYC / Verification",
    target: submission.user.name,
    details:
      parsed.data.reason || `Submission ${submission.id} marked ${status}.`,
  });

  revalidatePath("/admin/kyc");
  revalidatePath("/admin");
  revalidatePath("/seller/verification");
  return {
    ok: true,
    message: status === "VERIFIED" ? "KYC approved." : "KYC rejected.",
  };
}

export async function setUserStatusAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const check = await checkAdmin("suspend_users");
  if (!check.ok) return check;
  const admin = check.user;

  const parsed = userStatusSchema.safeParse({
    userId: formData.get("userId"),
    status: formData.get("status"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }
  if (parsed.data.userId === admin.id) {
    return { ok: false, message: "You cannot suspend your own account." };
  }
  if (parsed.data.status === "SUSPENDED" && !parsed.data.reason) {
    return {
      ok: false,
      message: "Add a reason before suspending an account.",
      fieldErrors: { reason: ["A suspension reason is required."] },
    };
  }

  const target = await db.user.findUnique({
    where: { id: parsed.data.userId },
  });
  if (!target) return { ok: false, message: "User not found." };

  await db.user.update({
    where: { id: target.id },
    data: { status: parsed.data.status },
  });

  if (parsed.data.status === "SUSPENDED") {
    await revokeAllSessions(target.id);
  }

  await notifyUser(target.id, {
    type: `USER_${parsed.data.status}`,
    title:
      parsed.data.status === "ACTIVE"
        ? "Account reinstated"
        : "Account suspended",
    body:
      parsed.data.status === "ACTIVE"
        ? "Your account has been reinstated."
        : `Your account was suspended. Reason: ${parsed.data.reason || "contact support."}`,
    href: "/login",
  });

  await writeAudit({
    actorId: admin.id,
    action: `USER_${parsed.data.status}`,
    module: "User Management",
    target: `${target.name} (${target.email})`,
    details: parsed.data.reason || `Status set to ${parsed.data.status}.`,
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return {
    ok: true,
    message:
      parsed.data.status === "ACTIVE"
        ? "Account reinstated."
        : "Account suspended.",
  };
}

export async function logUserReadOnlyViewAction(userId: string): Promise<void> {
  const check = await checkAdmin("view_users");
  if (!check.ok) return;

  const target = await db.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true },
  });
  if (!target) return;

  await writeAudit({
    actorId: check.user.id,
    action: "USER_READONLY_VIEWED",
    module: "User Management",
    target: `${target.name} (${target.email})`,
    details:
      "Read-only account summary opened. No impersonation session was created.",
  });
}

export async function issueResetLinkAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const check = await checkAdmin("support_actions");
  if (!check.ok) return check;
  const admin = check.user;

  const parsed = resetLinkSchema.safeParse({ userId: formData.get("userId") });
  if (!parsed.success) return { ok: false, message: "Choose a user." };

  const target = await db.user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true, name: true },
  });
  if (!target) return { ok: false, message: "User not found." };

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");

  await db.passwordResetToken.create({
    data: {
      userId: target.id,
      tokenHash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      createdById: admin.id,
    },
  });

  await writeAudit({
    actorId: admin.id,
    action: "PASSWORD_RESET_ISSUED",
    module: "Support",
    target: target.name,
    details: "One-time reset link issued (24 hour expiry).",
  });

  const base = process.env.APP_URL ?? "http://localhost:3000";
  revalidatePath("/admin/support");
  return {
    ok: true,
    message:
      "One-time reset link generated. Share it securely; it expires in 24 hours.",
    data: { resetUrl: `${base}/reset-password/${token}` },
  };
}

export async function invalidateUserSessionsAction(
  formData: FormData,
): Promise<void> {
  const check = await checkAdmin("support_actions");
  if (!check.ok) return;
  const admin = check.user;

  const userId = formData.get("userId");
  if (typeof userId !== "string" || !userId) return;

  const target = await db.user.findUnique({
    where: { id: userId },
    select: { name: true },
  });
  if (!target) return;

  await revokeAllSessions(userId);
  await writeAudit({
    actorId: admin.id,
    action: "SESSIONS_INVALIDATED",
    module: "Support",
    target: target.name,
    details: "All sessions revoked and session version incremented.",
  });
  revalidatePath("/admin/support");
  revalidatePath("/admin/users");
}

export async function resolveReportAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const check = await checkAdmin("handle_reports");
  if (!check.ok) return check;
  const admin = check.user;

  const parsed = reportResolveSchema.safeParse({
    reportId: formData.get("reportId"),
    status: formData.get("status"),
    resolution: formData.get("resolution"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const report = await db.report.findUnique({
    where: { id: parsed.data.reportId },
  });
  if (!report) return { ok: false, message: "Report not found." };

  await db.report.update({
    where: { id: report.id },
    data: {
      status: parsed.data.status,
      resolution: parsed.data.resolution,
      resolvedById:
        parsed.data.status === "UNDER_INVESTIGATION" ? null : admin.id,
    },
  });

  await writeAudit({
    actorId: admin.id,
    action: `REPORT_${parsed.data.status}`,
    module: "Fraud & Reports",
    target: report.reasonCategory,
    details: parsed.data.resolution,
  });

  revalidatePath("/admin/reports");
  revalidatePath("/admin");
  return { ok: true, message: "Report updated." };
}

export async function refundPaymentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const check = await checkAdmin("process_refunds");
  if (!check.ok) return check;
  const admin = check.user;

  const parsed = refundSchema.safeParse({
    paymentId: formData.get("paymentId"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the refund form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const payment = await db.payment.findUnique({
    where: { id: parsed.data.paymentId },
    include: { user: { select: { id: true, name: true } } },
  });
  if (!payment) return { ok: false, message: "Payment not found." };
  if (!["SUCCEEDED", "HELD"].includes(payment.status)) {
    return { ok: false, message: "This payment cannot be refunded." };
  }

  const config = await db.systemConfig.findUnique({ where: { id: "global" } });
  const threshold = Number(config?.refundThreshold ?? 500_000);
  const amount = Number(payment.amount);

  if (amount > threshold && admin.adminRole !== "SUPER_ADMIN") {
    return {
      ok: false,
      message: `Refunds above ৳${threshold.toLocaleString("en-IN")} require Super Admin approval.`,
    };
  }

  await db.$transaction([
    db.payment.update({
      where: { id: payment.id },
      data: { status: "REFUNDED", refundedAt: new Date() },
    }),
    db.refund.create({
      data: {
        paymentId: payment.id,
        amount: payment.amount,
        reason: parsed.data.reason,
        processedById: admin.id,
      },
    }),
  ]);

  await notifyUser(payment.userId, {
    type: "PAYMENT_REFUNDED",
    title: "Payment refunded",
    body: `A refund of ৳${amount.toLocaleString("en-IN")} was processed for ${payment.description}.`,
    href: "/seller/profile",
  });

  await writeAudit({
    actorId: admin.id,
    action: "PAYMENT_REFUNDED",
    module: "Payments & Billing",
    target: payment.invoiceNumber ?? payment.id,
    details: `Refunded ৳${amount.toLocaleString("en-IN")}. Reason: ${parsed.data.reason}`,
  });

  revalidatePath("/admin/billing");
  revalidatePath("/admin");
  return { ok: true, message: "Refund processed." };
}

export async function saveNeighborhoodAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const check = await checkAdmin("manage_cms");
  if (!check.ok) return check;
  const admin = check.user;

  const parsed = neighborhoodSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    region: formData.get("region"),
    avgPrice: formData.get("avgPrice"),
    isFeatured: formData.get("isFeatured"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    if (parsed.data.id) {
      await db.neighborhood.update({
        where: { id: parsed.data.id },
        data: {
          name: parsed.data.name,
          region: parsed.data.region,
          avgPrice: parsed.data.avgPrice,
          isFeatured: parsed.data.isFeatured,
          status: parsed.data.status,
        },
      });
    } else {
      await db.neighborhood.create({
        data: {
          name: parsed.data.name,
          region: parsed.data.region,
          avgPrice: parsed.data.avgPrice,
          isFeatured: parsed.data.isFeatured,
          status: parsed.data.status,
        },
      });
    }
  } catch {
    return {
      ok: false,
      message: "A neighborhood with this name already exists.",
    };
  }

  await writeAudit({
    actorId: admin.id,
    action: parsed.data.id ? "CMS_CITY_UPDATED" : "CMS_CITY_CREATED",
    module: "Content Management",
    target: `${parsed.data.name}, ${parsed.data.region}`,
    details: `Neighborhood status: ${parsed.data.status}.`,
  });

  revalidatePath("/admin/cms");
  revalidatePath("/properties");
  revalidatePath("/");
  return { ok: true, message: "Neighborhood saved." };
}

export async function sendBroadcastAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const check = await checkAdmin("send_broadcasts");
  if (!check.ok) return check;
  const admin = check.user;

  const parsed = broadcastSchema.safeParse({
    subject: formData.get("subject"),
    body: formData.get("body"),
    audience: formData.get("audience"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the broadcast form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  await db.broadcast.create({
    data: {
      subject: parsed.data.subject,
      body: parsed.data.body,
      audience: parsed.data.audience,
      sentById: admin.id,
    },
  });

  const recipients = await db.user.findMany({
    where: {
      status: "ACTIVE",
      ...(parsed.data.audience === "ALL" ? {} : { role: parsed.data.audience }),
    },
    select: { id: true },
    take: 500,
  });

  if (recipients.length > 0) {
    await db.notification.createMany({
      data: recipients.map((recipient) => ({
        userId: recipient.id,
        type: "BROADCAST",
        title: parsed.data.subject,
        body: parsed.data.body,
        href: null,
      })),
    });
  }

  await writeAudit({
    actorId: admin.id,
    action: "BROADCAST_SENT",
    module: "Communications",
    target: parsed.data.subject,
    details: `Sent to ${parsed.data.audience} (${recipients.length} recipients).`,
  });

  revalidatePath("/admin/communications");
  return {
    ok: true,
    message: `Broadcast sent to ${recipients.length} recipients.`,
  };
}

export async function updateSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const check = await checkAdmin("system_settings");
  if (!check.ok) return check;
  const admin = check.user;

  const parsed = settingsSchema.safeParse({
    platformName: formData.get("platformName"),
    defaultCurrency: formData.get("defaultCurrency"),
    areaUnit: formData.get("areaUnit"),
    timezone: formData.get("timezone"),
    maintenanceMode: formData.get("maintenanceMode"),
    kycMandatoryForSellers: formData.get("kycMandatoryForSellers"),
    autoApproveVerifiedSellers: formData.get("autoApproveVerifiedSellers"),
    freeListingsLimit: formData.get("freeListingsLimit"),
    listingExpiryDays: formData.get("listingExpiryDays"),
    refundThreshold: formData.get("refundThreshold"),
    watermarkKYCDocuments: formData.get("watermarkKYCDocuments"),
    docAutoPurgeDays: formData.get("docAutoPurgeDays"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the settings form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  await db.systemConfig.upsert({
    where: { id: "global" },
    update: parsed.data,
    create: { id: "global", ...parsed.data },
  });

  await writeAudit({
    actorId: admin.id,
    action: "SYSTEM_CONFIG_UPDATED",
    module: "System Settings",
    target: "Global configuration",
    details: "Platform settings updated.",
  });

  revalidatePath("/admin/settings");
  revalidatePath("/admin");
  return { ok: true, message: "Settings saved." };
}

export async function toggleFeatureFlagAction(
  formData: FormData,
): Promise<void> {
  const check = await checkAdmin("system_settings");
  if (!check.ok) return;
  const admin = check.user;

  const key = formData.get("key");
  const enabled = formData.get("enabled") === "true";
  if (typeof key !== "string" || !key) return;

  await db.featureFlag.upsert({
    where: { key },
    update: { enabled },
    create: { key, label: key, enabled },
  });

  await writeAudit({
    actorId: admin.id,
    action: "FEATURE_FLAG_UPDATED",
    module: "System Settings",
    target: key,
    details: `Feature flag ${enabled ? "enabled" : "disabled"}.`,
  });

  revalidatePath("/admin/settings");
}

export async function resolveDisputeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const check = await checkAdmin("resolve_disputes");
  if (!check.ok) return check;
  const admin = check.user;

  const parsed = disputeResolveSchema.safeParse({
    disputeId: formData.get("disputeId"),
    status: formData.get("status"),
    resolution: formData.get("resolution"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const dispute = await db.dispute.findUnique({
    where: { id: parsed.data.disputeId },
  });
  if (!dispute) return { ok: false, message: "Dispute not found." };

  await db.dispute.update({
    where: { id: dispute.id },
    data: { status: parsed.data.status, resolution: parsed.data.resolution },
  });

  await writeAudit({
    actorId: admin.id,
    action: `DISPUTE_${parsed.data.status}`,
    module: "Disputes",
    target: dispute.subject,
    details: parsed.data.resolution,
  });

  revalidatePath("/admin/disputes");
  return { ok: true, message: "Dispute updated." };
}
