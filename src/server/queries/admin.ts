import "server-only";
import {
  Prisma,
  type KycStatus,
  type ModerationStatus,
  type Role,
  type UserStatus,
} from "@prisma/client";
import { db } from "@/server/db";
import { toNumber } from "@/lib/format";

export async function getAdminDashboard() {
  const [
    pendingListings,
    pendingKyc,
    openReports,
    openDisputes,
    usersCount,
    approvedListings,
    views,
    revenue,
    recentAudit,
    slaFeed,
    kycPreview,
    reportsPreview,
    config,
  ] = await Promise.all([
    db.listing.count({ where: { moderationStatus: { in: ["PENDING", "CHANGES_REQUESTED"] } } }),
    db.kycSubmission.count({ where: { status: "PENDING" } }),
    db.report.count({ where: { status: { in: ["OPEN", "UNDER_INVESTIGATION"] } } }),
    db.dispute.count({ where: { status: { in: ["OPEN", "UNDER_REVIEW"] } } }),
    db.user.count(),
    db.listing.count({ where: { moderationStatus: "APPROVED" } }),
    db.listing.aggregate({ _sum: { viewsCount: true } }),
    db.payment.aggregate({ where: { status: "SUCCEEDED" }, _sum: { amount: true } }),
    db.auditLog.findMany({
      include: { actor: { select: { name: true, adminRole: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    db.listing.findMany({
      where: { moderationStatus: { in: ["PENDING", "CHANGES_REQUESTED"] } },
      include: {
        seller: { select: { name: true } },
        neighborhood: true,
        images: { take: 1, orderBy: { sortOrder: "asc" } },
      },
      orderBy: { createdAt: "asc" },
      take: 6,
    }),
    db.kycSubmission.findMany({
      where: { status: "PENDING" },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "asc" },
      take: 4,
    }),
    db.report.findMany({
      where: { status: { in: ["OPEN", "UNDER_INVESTIGATION"] } },
      include: {
        targetListing: { select: { title: true } },
        targetUser: { select: { name: true } },
      },
      orderBy: { createdAt: "asc" },
      take: 4,
    }),
    db.systemConfig.findUnique({ where: { id: "global" } }),
  ]);

  return {
    pendingListings,
    pendingKyc,
    openReports,
    openDisputes,
    usersCount,
    approvedListings,
    totalViews: views._sum.viewsCount ?? 0,
    revenue: toNumber(revenue._sum.amount),
    recentAudit: recentAudit.map((log) => ({
      id: log.id,
      action: log.action,
      module: log.module,
      target: log.target,
      details: log.details,
      createdAt: log.createdAt.toISOString(),
      actor: log.actor?.name ?? "System",
      role: log.actor?.adminRole ?? null,
    })),
    slaFeed: slaFeed.map((listing) => ({
      id: listing.id,
      title: listing.title,
      seller: listing.seller.name,
      neighborhood: listing.neighborhood
        ? `${listing.neighborhood.name}, ${listing.neighborhood.region}`
        : "—",
      price: toNumber(listing.price),
      status: listing.moderationStatus,
      featured: listing.featured,
      createdAt: listing.createdAt.toISOString(),
      imageUrl:
        listing.images[0]?.url ??
        (listing.images[0]?.fileId ? `/files/${listing.images[0].fileId}` : null),
    })),
    kycPreview: kycPreview.map((submission) => ({
      id: submission.id,
      user: submission.user.name,
      email: submission.user.email,
      idType: submission.idType,
      createdAt: submission.createdAt.toISOString(),
    })),
    reportsPreview: reportsPreview.map((report) => ({
      id: report.id,
      target: report.targetListing?.title ?? report.targetUser?.name ?? "—",
      reason: report.reasonCategory,
      severity: report.severity,
      status: report.status,
      createdAt: report.createdAt.toISOString(),
    })),
    refundThreshold: toNumber(config?.refundThreshold ?? 500_000),
  };
}

export async function getModerationQueue(status?: string, query?: string) {
  const normalizedStatus: ModerationStatus | "ALL" =
    status === "ALL"
      ? "ALL"
      : ["PENDING", "CHANGES_REQUESTED", "APPROVED", "REJECTED"].includes(status ?? "")
        ? (status as ModerationStatus)
        : "PENDING";

  const where: Prisma.ListingWhereInput = {};
  if (normalizedStatus !== "ALL") where.moderationStatus = normalizedStatus;
  if (query) {
    where.OR = [
      { title: { contains: query, mode: "insensitive" } },
      { seller: { name: { contains: query, mode: "insensitive" } } },
      { neighborhood: { name: { contains: query, mode: "insensitive" } } },
    ];
  }

  const [rows, hashRows] = await Promise.all([
    db.listing.findMany({
      where,
      include: {
        seller: { select: { id: true, name: true, email: true, kycStatus: true } },
        neighborhood: true,
        images: {
          orderBy: { sortOrder: "asc" },
          include: { file: { select: { sha256: true } } },
        },
        documents: { include: { file: { select: { id: true, mimeType: true } } } },
        _count: { select: { reports: true, savedBy: true } },
      },
      orderBy: {
        createdAt:
          normalizedStatus === "PENDING" || normalizedStatus === "CHANGES_REQUESTED"
            ? "asc"
            : "desc",
      },
    }),
    db.listingImage.findMany({
      where: { fileId: { not: null }, file: { is: { sha256: { not: null } } } },
      select: { listingId: true, file: { select: { sha256: true } } },
    }),
  ]);

  const hashOwners = new Map<string, Set<string>>();
  for (const row of hashRows) {
    const hash = row.file?.sha256;
    if (!hash) continue;
    const owners = hashOwners.get(hash) ?? new Set<string>();
    owners.add(row.listingId);
    hashOwners.set(hash, owners);
  }
  const duplicateHashes = new Set(
    [...hashOwners.entries()]
      .filter(([, owners]) => owners.size > 1)
      .map(([hash]) => hash),
  );

  return rows.map((listing) => ({
    id: listing.id,
    title: listing.title,
    description: listing.description,
    seller: {
      id: listing.seller.id,
      name: listing.seller.name,
      email: listing.seller.email,
      kycStatus: listing.seller.kycStatus,
    },
    location: listing.neighborhood
      ? `${listing.neighborhood.name}, ${listing.neighborhood.region}`
      : "—",
    compAvgPrice: listing.neighborhood?.avgPrice
      ? toNumber(listing.neighborhood.avgPrice)
      : null,
    purpose: listing.purpose,
    type: listing.type,
    price: toNumber(listing.price),
    beds: listing.beds,
    baths: listing.baths,
    areaSqFt: listing.areaSqFt,
    status: listing.moderationStatus,
    rejectionReason: listing.rejectionReason,
    featured: listing.featured,
    reports: listing._count.reports,
    saved: listing._count.savedBy,
    duplicateImage: listing.images.some((image) => {
      const hash = image.file?.sha256;
      return Boolean(hash && duplicateHashes.has(hash));
    }),
    createdAt: listing.createdAt.toISOString(),
    images: listing.images.map((image) => ({
      id: image.id,
      url: image.url ?? (image.fileId ? `/files/${image.fileId}` : null),
    })),
    documents: listing.documents.map((document) => ({
      id: document.id,
      title: document.title,
      fileId: document.fileId,
    })),
  }));
}

export async function getModerationCounts() {
  const rows = await db.listing.groupBy({
    by: ["moderationStatus"],
    _count: { _all: true },
  });

  const counts: Record<ModerationStatus, number> = {
    DRAFT: 0,
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0,
    CHANGES_REQUESTED: 0,
  };
  for (const row of rows) counts[row.moderationStatus] = row._count._all;
  return counts;
}

export async function getKycCounts() {
  const [rows, oldest] = await Promise.all([
    db.kycSubmission.groupBy({ by: ["status"], _count: { _all: true } }),
    db.kycSubmission.findFirst({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
  ]);

  const counts: Record<KycStatus, number> = {
    NOT_SUBMITTED: 0,
    PENDING: 0,
    VERIFIED: 0,
    REJECTED: 0,
  };
  for (const row of rows) counts[row.status] = row._count._all;

  return {
    counts,
    oldestPendingAt: oldest?.createdAt.toISOString() ?? null,
  };
}

export async function getKycQueue(status?: string, query?: string) {
  const normalizedStatus: KycStatus | "ALL" =
    status === "ALL"
      ? "ALL"
      : ["PENDING", "VERIFIED", "REJECTED"].includes(status ?? "")
        ? (status as KycStatus)
        : "PENDING";

  const where: Prisma.KycSubmissionWhereInput = {};
  if (normalizedStatus !== "ALL") where.status = normalizedStatus;
  if (query) {
    where.OR = [
      { user: { name: { contains: query, mode: "insensitive" } } },
      { user: { email: { contains: query, mode: "insensitive" } } },
      { idType: { contains: query, mode: "insensitive" } },
      { ownershipDocType: { contains: query, mode: "insensitive" } },
      { propertyAddress: { contains: query, mode: "insensitive" } },
    ];
  }

  const rows = await db.kycSubmission.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          kycStatus: true,
          createdAt: true,
          profile: { select: { phone: true, location: true } },
        },
      },
      reviewer: { select: { name: true } },
      documents: {
        include: { file: { select: { id: true, mimeType: true, sizeBytes: true } } },
      },
    },
    orderBy: { createdAt: normalizedStatus === "PENDING" ? "asc" : "desc" },
  });

  return rows.map((submission) => ({
    id: submission.id,
    user: {
      id: submission.user.id,
      name: submission.user.name,
      email: submission.user.email,
      role: submission.user.role,
      kycStatus: submission.user.kycStatus,
      phone: submission.user.profile?.phone ?? null,
      location: submission.user.profile?.location ?? null,
      joinedAt: submission.user.createdAt.toISOString(),
    },
    idType: submission.idType,
    idNumberMasked: submission.idNumberMasked,
    ownershipDocType: submission.ownershipDocType,
    propertyAddress: submission.propertyAddress,
    tamperRiskScore: submission.tamperRiskScore,
    nameMatchScore: submission.nameMatchScore,
    pepSanctionsCheck: submission.pepSanctionsCheck,
    status: submission.status,
    notes: submission.notes,
    reviewer: submission.reviewer?.name ?? null,
    reviewedAt: submission.reviewedAt?.toISOString() ?? null,
    createdAt: submission.createdAt.toISOString(),
    documents: submission.documents.map((document) => ({
      id: document.id,
      label: document.label,
      fileId: document.fileId,
      mimeType: document.file.mimeType,
      sizeBytes: document.file.sizeBytes,
    })),
  }));
}

export async function getUsersOverview() {
  const [roleRows, statusRows, pendingKyc] = await Promise.all([
    db.user.groupBy({ by: ["role"], _count: { _all: true } }),
    db.user.groupBy({ by: ["status"], _count: { _all: true } }),
    db.user.count({ where: { kycStatus: "PENDING" } }),
  ]);

  const roles: Record<Role, number> = { BUYER: 0, SELLER: 0, ADMIN: 0 };
  for (const row of roleRows) roles[row.role] = row._count._all;

  const statuses: Record<UserStatus, number> = { ACTIVE: 0, SUSPENDED: 0 };
  for (const row of statusRows) statuses[row.status] = row._count._all;

  return {
    total: roles.BUYER + roles.SELLER + roles.ADMIN,
    buyers: roles.BUYER,
    sellers: roles.SELLER,
    admins: roles.ADMIN,
    active: statuses.ACTIVE,
    suspended: statuses.SUSPENDED,
    pendingKyc,
  };
}

export async function getUsersRegistry(
  filters: {
    q?: string;
    role?: Role | "ALL";
    status?: UserStatus | "ALL";
    page?: number;
    pageSize?: number;
  } = {},
) {
  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Math.floor(filters.pageSize ?? 25)));

  const where: Prisma.UserWhereInput = {};
  if (filters.q) {
    where.OR = [
      { name: { contains: filters.q, mode: "insensitive" } },
      { email: { contains: filters.q, mode: "insensitive" } },
      { profile: { is: { phone: { contains: filters.q, mode: "insensitive" } } } },
      { profile: { is: { location: { contains: filters.q, mode: "insensitive" } } } },
    ];
  }
  if (filters.role && filters.role !== "ALL") where.role = filters.role;
  if (filters.status && filters.status !== "ALL") where.status = filters.status;

  const [rows, total] = await Promise.all([
    db.user.findMany({
      where,
      include: {
        profile: true,
        _count: {
          select: {
            listings: true,
            savedListings: true,
            offers: true,
            sessions: true,
            inquiries: true,
            viewingsAsBuyer: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.user.count({ where }),
  ]);

  return {
    rows: rows.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      adminRole: user.adminRole,
      status: user.status,
      kycStatus: user.kycStatus,
      phone: user.profile?.phone ?? null,
      location: user.profile?.location ?? null,
      createdAt: user.createdAt.toISOString(),
      listings: user._count.listings,
      saved: user._count.savedListings,
      offers: user._count.offers,
      sessions: user._count.sessions,
      inquiries: user._count.inquiries,
      viewings: user._count.viewingsAsBuyer,
    })),
    total,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getReports(status?: string) {
  const where: Prisma.ReportWhereInput =
    status && ["OPEN", "UNDER_INVESTIGATION", "RESOLVED", "DISMISSED"].includes(status)
      ? { status: status as "OPEN" | "UNDER_INVESTIGATION" | "RESOLVED" | "DISMISSED" }
      : {};

  const rows = await db.report.findMany({
    where,
    include: {
      targetListing: { select: { id: true, title: true } },
      targetUser: { select: { id: true, name: true, email: true } },
      reportedBy: { select: { name: true, email: true } },
      resolvedBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((report) => ({
    id: report.id,
    targetType: report.targetType,
    target: report.targetListing?.title ?? report.targetUser?.name ?? "—",
    targetId: report.targetListingId ?? report.targetUserId ?? "—",
    reasonCategory: report.reasonCategory,
    details: report.details,
    severity: report.severity,
    status: report.status,
    resolution: report.resolution,
    reportedBy: report.reportedBy.name,
    resolvedBy: report.resolvedBy?.name ?? null,
    createdAt: report.createdAt.toISOString(),
  }));
}

export async function getDisputes() {
  const rows = await db.dispute.findMany({
    include: {
      listing: { select: { id: true, title: true } },
      openedBy: { select: { name: true } },
      against: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const subjects = [...new Set(rows.map((dispute) => dispute.subject))];
  const historyLogs =
    subjects.length > 0
      ? await db.auditLog.findMany({
          where: { module: "Disputes", target: { in: subjects } },
          include: { actor: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        })
      : [];

  const historyBySubject = new Map<
    string,
    {
      id: string;
      action: string;
      details: string | null;
      actor: string;
      createdAt: string;
    }[]
  >();
  for (const log of historyLogs) {
    if (!log.target) continue;
    const entries = historyBySubject.get(log.target) ?? [];
    entries.push({
      id: log.id,
      action: log.action,
      details: log.details,
      actor: log.actor?.name ?? "System",
      createdAt: log.createdAt.toISOString(),
    });
    historyBySubject.set(log.target, entries);
  }

  return rows.map((dispute) => ({
    id: dispute.id,
    subject: dispute.subject,
    details: dispute.details,
    status: dispute.status,
    resolution: dispute.resolution,
    listing: dispute.listing,
    openedBy: dispute.openedBy.name,
    against: dispute.against?.name ?? null,
    createdAt: dispute.createdAt.toISOString(),
    updatedAt: dispute.updatedAt.toISOString(),
    history: historyBySubject.get(dispute.subject) ?? [],
  }));
}

export async function getPayments() {
  const rows = await db.payment.findMany({
    include: {
      user: { select: { name: true, email: true } },
      invoice: true,
      refunds: { include: { processedBy: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((payment) => ({
    id: payment.id,
    description: payment.description,
    amount: toNumber(payment.amount),
    currency: payment.currency,
    status: payment.status,
    gatewayRef: payment.gatewayRef,
    invoiceNumber: payment.invoiceNumber ?? payment.invoice?.number ?? null,
    user: payment.user.name,
    email: payment.user.email,
    createdAt: payment.createdAt.toISOString(),
    refunds: payment.refunds.map((refund) => ({
      id: refund.id,
      amount: toNumber(refund.amount),
      reason: refund.reason,
      processedBy: refund.processedBy.name,
      createdAt: refund.createdAt.toISOString(),
    })),
  }));
}

export async function getAdminNeighborhoods() {
  const rows = await db.neighborhood.findMany({
    include: {
      _count: { select: { listings: true } },
    },
    orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
  });

  return rows.map((neighborhood) => ({
    id: neighborhood.id,
    name: neighborhood.name,
    region: neighborhood.region,
    status: neighborhood.status,
    isFeatured: neighborhood.isFeatured,
    avgPrice: neighborhood.avgPrice ? toNumber(neighborhood.avgPrice) : null,
    listings: neighborhood._count.listings,
    updatedAt: neighborhood.updatedAt.toISOString(),
  }));
}

function summarizeResponseTimes(
  samples: { createdAt: Date; respondedAt: Date | null }[],
) {
  const hours = samples
    .flatMap((sample) => {
      if (!sample.respondedAt) return [];
      const value = (sample.respondedAt.getTime() - sample.createdAt.getTime()) / 3_600_000;
      return value >= 0 && Number.isFinite(value) ? [value] : [];
    })
    .sort((a, b) => a - b);

  if (hours.length === 0) {
    return { total: samples.length, responded: 0, medianHours: null, averageHours: null };
  }

  const middle = Math.floor(hours.length / 2);
  const medianHours =
    hours.length % 2 === 0 ? (hours[middle - 1] + hours[middle]) / 2 : hours[middle];
  const averageHours = hours.reduce((sum, value) => sum + value, 0) / hours.length;

  return { total: samples.length, responded: hours.length, medianHours, averageHours };
}

export async function getAnalytics() {
  const [
    listingsByStatus,
    listingsByPurpose,
    offersByStatus,
    viewingsByStatus,
    neighborhoodRows,
    revenue,
    topListings,
    totalUsers,
    toursBooked,
    toursCompleted,
    offersSubmitted,
    offersAccepted,
    inquiryRows,
    offerRows,
  ] = await Promise.all([
    db.listing.groupBy({ by: ["moderationStatus"], _count: { _all: true } }),
    db.listing.groupBy({ by: ["purpose"], _count: { _all: true } }),
    db.offer.groupBy({ by: ["status"], _count: { _all: true } }),
    db.viewing.groupBy({ by: ["status"], _count: { _all: true } }),
    db.neighborhood.findMany({
      include: { _count: { select: { listings: true } } },
      orderBy: { name: "asc" },
    }),
    db.payment.aggregate({ where: { status: "SUCCEEDED" }, _sum: { amount: true } }),
    db.listing.findMany({
      select: { id: true, title: true, viewsCount: true, price: true, _count: { select: { offers: true, inquiries: true } } },
      orderBy: { viewsCount: "desc" },
      take: 6,
    }),
    db.user.count(),
    db.viewing.count(),
    db.viewing.count({ where: { status: "COMPLETED" } }),
    db.offer.count(),
    db.offer.count({ where: { status: "ACCEPTED" } }),
    db.inquiry.findMany({
      select: {
        createdAt: true,
        replies: {
          select: { createdAt: true },
          orderBy: { createdAt: "asc" },
          take: 1,
        },
      },
    }),
    db.offer.findMany({
      select: {
        createdAt: true,
        events: {
          where: { type: { in: ["COUNTERED", "ACCEPTED", "REJECTED"] } },
          select: { createdAt: true },
          orderBy: { createdAt: "asc" },
          take: 1,
        },
      },
    }),
  ]);

  return {
    listingsByStatus: listingsByStatus.map((row) => ({ label: row.moderationStatus, value: row._count._all })),
    listingsByPurpose: listingsByPurpose.map((row) => ({ label: row.purpose, value: row._count._all })),
    offersByStatus: offersByStatus.map((row) => ({ label: row.status, value: row._count._all })),
    viewingsByStatus: viewingsByStatus.map((row) => ({ label: row.status, value: row._count._all })),
    neighborhoods: neighborhoodRows.map((row) => ({ label: row.name, value: row._count.listings })),
    revenue: toNumber(revenue._sum.amount),
    totalUsers,
    topListings: topListings.map((listing) => ({
      id: listing.id,
      title: listing.title,
      views: listing.viewsCount,
      price: toNumber(listing.price),
      offers: listing._count.offers,
      inquiries: listing._count.inquiries,
    })),
    tourFunnel: {
      toursBooked,
      toursCompleted,
      offersSubmitted,
      offersAccepted,
    },
    responseTimes: {
      inquiries: summarizeResponseTimes(
        inquiryRows.map((inquiry) => ({
          createdAt: inquiry.createdAt,
          respondedAt: inquiry.replies[0]?.createdAt ?? null,
        })),
      ),
      offers: summarizeResponseTimes(
        offerRows.map((offer) => ({
          createdAt: offer.createdAt,
          respondedAt: offer.events[0]?.createdAt ?? null,
        })),
      ),
    },
  };
}

export async function getBroadcasts() {
  const rows = await db.broadcast.findMany({
    include: { sentBy: { select: { name: true } } },
    orderBy: { sentAt: "desc" },
    take: 30,
  });
  return rows.map((broadcast) => ({
    id: broadcast.id,
    subject: broadcast.subject,
    body: broadcast.body,
    audience: broadcast.audience,
    sentBy: broadcast.sentBy.name,
    sentAt: broadcast.sentAt.toISOString(),
  }));
}

export async function getSystemConfig() {
  return db.systemConfig.findUnique({ where: { id: "global" } });
}

export async function getFeatureFlags() {
  return db.featureFlag.findMany({ orderBy: { label: "asc" } });
}

function auditWhere(filters: { module?: string; q?: string }): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = {};
  if (filters.module) where.module = filters.module;
  if (filters.q) {
    where.OR = [
      { action: { contains: filters.q, mode: "insensitive" } },
      { module: { contains: filters.q, mode: "insensitive" } },
      { target: { contains: filters.q, mode: "insensitive" } },
      { details: { contains: filters.q, mode: "insensitive" } },
      { actor: { name: { contains: filters.q, mode: "insensitive" } } },
      { actor: { email: { contains: filters.q, mode: "insensitive" } } },
    ];
  }
  return where;
}

export async function getAuditLogs(
  filters: { module?: string; q?: string; page?: number; pageSize?: number } = {},
) {
  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const pageSize = Math.min(200, Math.max(1, Math.floor(filters.pageSize ?? 40)));
  const where = auditWhere(filters);

  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      include: { actor: { select: { name: true, adminRole: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.auditLog.count({ where }),
  ]);

  return {
    rows: rows.map((log) => ({
      id: log.id,
      action: log.action,
      module: log.module,
      target: log.target,
      details: log.details,
      ip: log.ip,
      actor: log.actor?.name ?? "System",
      role: log.actor?.adminRole ?? null,
      createdAt: log.createdAt.toISOString(),
    })),
    total,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAuditLogsForExport(
  filters: { module?: string; q?: string; limit?: number } = {},
) {
  const where = auditWhere(filters);
  const rows = await db.auditLog.findMany({
    where,
    include: { actor: { select: { name: true, adminRole: true } } },
    orderBy: { createdAt: "desc" },
    take: Math.min(10_000, Math.max(1, filters.limit ?? 5_000)),
  });

  return rows.map((log) => ({
    id: log.id,
    action: log.action,
    module: log.module,
    target: log.target,
    details: log.details,
    ip: log.ip,
    actor: log.actor?.name ?? "System",
    role: log.actor?.adminRole ?? null,
    createdAt: log.createdAt.toISOString(),
  }));
}

export async function getAuditModules() {
  const rows = await db.auditLog.findMany({
    select: { module: true },
    distinct: ["module"],
    orderBy: { module: "asc" },
  });
  return rows.map((row) => row.module);
}

export async function getAuditOverview() {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [total, last24h, actors, modules] = await Promise.all([
    db.auditLog.count(),
    db.auditLog.count({ where: { createdAt: { gte: since } } }),
    db.auditLog.groupBy({
      by: ["actorId"],
      where: { actorId: { not: null } },
      _count: { _all: true },
    }),
    db.auditLog.groupBy({ by: ["module"], _count: { _all: true } }),
  ]);

  return { total, last24h, actors: actors.length, modules: modules.length };
}

export async function getSupportUsers(query?: string) {
  const where: Prisma.UserWhereInput = query
    ? {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
        ],
      }
    : {};

  const rows = await db.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      sessionVersion: true,
      createdAt: true,
      _count: { select: { sessions: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return rows.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    sessionVersion: user.sessionVersion,
    sessions: user._count.sessions,
    createdAt: user.createdAt.toISOString(),
  }));
}
