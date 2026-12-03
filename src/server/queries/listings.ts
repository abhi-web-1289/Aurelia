import "server-only";
import { cache } from "react";
import { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { PAGE_SIZE } from "@/lib/constants";
import { toNumber } from "@/lib/format";
import type {
  HeroCardData,
  ListingCardData,
  ListingDetailData,
  Option,
} from "@/lib/types";

const cardInclude = {
  images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
  neighborhood: true,
  seller: { select: { id: true, name: true } },
} satisfies Prisma.ListingInclude;

type CardListing = Prisma.ListingGetPayload<{ include: typeof cardInclude }>;

function listingImageUrl(
  image: { url: string | null; fileId: string | null } | undefined,
): string | null {
  if (!image) return null;
  return image.url ?? (image.fileId ? `/files/${image.fileId}` : null);
}

function toListingCard(listing: CardListing): ListingCardData {
  return {
    id: listing.id,
    title: listing.title,
    location: listing.neighborhood
      ? `${listing.neighborhood.name}, ${listing.neighborhood.region}`
      : "Bangladesh",
    purpose: listing.purpose,
    type: listing.type,
    price: toNumber(listing.price),
    beds: listing.beds,
    baths: listing.baths,
    areaSqFt: listing.areaSqFt,
    imageUrl: listingImageUrl(listing.images[0]),
    featured: listing.featured,
    moderationStatus: listing.moderationStatus,
    sellerId: listing.sellerId,
    sellerName: listing.seller.name,
    createdAt: listing.createdAt.toISOString(),
    viewsCount: listing.viewsCount,
  };
}

export type ListingFilters = {
  q?: string;
  purpose?: string;
  type?: string;
  neighborhood?: string;
  beds?: string;
  price?: string;
  sort?: string;
  page?: string;
};

function priceRange(price?: string): Prisma.DecimalFilter | undefined {
  const crore = 10_000_000;
  switch (price) {
    case "under-1":
      return { lt: crore };
    case "1-3":
      return { gte: crore, lt: 3 * crore };
    case "3-10":
      return { gte: 3 * crore, lt: 10 * crore };
    case "10-plus":
      return { gte: 10 * crore };
    default:
      return undefined;
  }
}

export async function getPublicListings(filters: ListingFilters) {
  const page = Math.max(1, Number.parseInt(filters.page ?? "1", 10) || 1);
  const where: Prisma.ListingWhereInput = {
    moderationStatus: "APPROVED",
  };

  const query = filters.q?.trim();
  if (query) {
    const terms = query.split(/[,\s]+/).filter(Boolean).slice(0, 6);
    if (terms.length > 0) {
      where.AND = terms.map(
        (term): Prisma.ListingWhereInput => ({
          OR: [
            { title: { contains: term, mode: "insensitive" } },
            { description: { contains: term, mode: "insensitive" } },
            {
              neighborhood: {
                name: { contains: term, mode: "insensitive" },
              },
            },
            {
              neighborhood: {
                region: { contains: term, mode: "insensitive" },
              },
            },
          ],
        }),
      );
    }
  }
  if (filters.purpose && ["SALE", "RENT", "NEW"].includes(filters.purpose)) {
    where.purpose = filters.purpose as "SALE" | "RENT" | "NEW";
  }
  if (filters.type) where.type = filters.type;
  if (filters.neighborhood) where.neighborhoodId = filters.neighborhood;
  if (filters.beds) {
    const beds = Number.parseInt(filters.beds, 10);
    if (Number.isFinite(beds)) where.beds = { gte: beds };
  }
  const price = priceRange(filters.price);
  if (price) where.price = price;

  const orderBy: Prisma.ListingOrderByWithRelationInput[] =
    filters.sort === "price-asc"
      ? [{ price: "asc" }]
      : filters.sort === "price-desc"
        ? [{ price: "desc" }]
        : filters.sort === "popular"
          ? [{ viewsCount: "desc" }]
          : [{ featured: "desc" }, { createdAt: "desc" }];

  const [total, rows] = await db.$transaction([
    db.listing.count({ where }),
    db.listing.findMany({
      where,
      include: cardInclude,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  return {
    items: rows.map(toListingCard),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getHeroShowcase(): Promise<HeroCardData[]> {
  const rows = await db.listing.findMany({
    where: { moderationStatus: "APPROVED", featured: true },
    include: { images: { orderBy: { sortOrder: "asc" }, take: 2 } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: 10,
  });

  return rows.flatMap((row) =>
    row.images.flatMap((image) => {
      const imageUrl = listingImageUrl(image);
      return imageUrl ? [{ listingId: row.id, title: row.title, imageUrl }] : [];
    }),
  );
}

export async function getFeaturedListings(limit = 4): Promise<ListingCardData[]> {
  const featured = await db.listing.findMany({
    where: { moderationStatus: "APPROVED", featured: true },
    include: cardInclude,
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  if (featured.length >= limit) return featured.map(toListingCard);

  const fallback = await db.listing.findMany({
    where: {
      moderationStatus: "APPROVED",
      id: { notIn: featured.map((listing) => listing.id) },
    },
    include: cardInclude,
    orderBy: { createdAt: "desc" },
    take: limit - featured.length,
  });

  return [...featured, ...fallback].map(toListingCard);
}

const getListingDetail = cache(async (id: string) => {
  return db.listing.findUnique({
    where: { id },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      amenities: true,
      neighborhood: true,
      advisor: true,
      seller: { select: { id: true, name: true } },
    },
  });
});

export async function getListingById(
  id: string,
  userId?: string,
): Promise<ListingDetailData | null> {
  const [listing, saved] = await Promise.all([
    getListingDetail(id),
    userId
      ? db.savedListing.findUnique({
          where: { userId_listingId: { userId, listingId: id } },
          select: { userId: true },
        })
      : null,
  ]);

  if (!listing) return null;

  const images = listing.images
    .map((image) => ({
      id: image.id,
      url: listingImageUrl(image),
      alt: image.alt,
    }))
    .filter((image): image is { id: string; url: string; alt: string | null } => Boolean(image.url));

  return {
    id: listing.id,
    title: listing.title,
    location: listing.neighborhood
      ? `${listing.neighborhood.name}, ${listing.neighborhood.region}`
      : "Bangladesh",
    purpose: listing.purpose,
    type: listing.type,
    price: toNumber(listing.price),
    beds: listing.beds,
    baths: listing.baths,
    areaSqFt: listing.areaSqFt,
    imageUrl: images[0]?.url ?? null,
    featured: listing.featured,
    moderationStatus: listing.moderationStatus,
    sellerId: listing.sellerId,
    sellerName: listing.seller.name,
    createdAt: listing.createdAt.toISOString(),
    viewsCount: listing.viewsCount,
    description: listing.description,
    lotSize: listing.lotSize,
    estYear: listing.estYear,
    hoa: listing.hoa ? toNumber(listing.hoa) : null,
    view: listing.view,
    pool: listing.pool,
    neighborhood: listing.neighborhood?.name ?? null,
    region: listing.neighborhood?.region ?? null,
    images,
    amenities: listing.amenities.map((amenity) => amenity.name),
    advisor: listing.advisor
      ? {
          id: listing.advisor.id,
          name: listing.advisor.name,
          title: listing.advisor.title,
          photoUrl: listing.advisor.photoUrl,
          phone: listing.advisor.phone,
          email: listing.advisor.email,
          region: listing.advisor.region,
        }
      : null,
    seller: listing.seller,
    saved: Boolean(saved),
  };
}

export async function getSavedListings(userId: string): Promise<ListingCardData[]> {
  const rows = await db.savedListing.findMany({
    where: { userId },
    include: { listing: { include: cardInclude } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((row) => ({ ...toListingCard(row.listing), saved: true }));
}

export async function getSavedListingIds(userId: string): Promise<string[]> {
  const rows = await db.savedListing.findMany({
    where: { userId },
    select: { listingId: true },
  });
  return rows.map((row) => row.listingId);
}

export async function getRecommendedListings(
  userId: string,
  limit = 3,
): Promise<ListingCardData[]> {
  const saved = await db.savedListing.findMany({
    where: { userId },
    select: { listingId: true },
  });
  const rows = await db.listing.findMany({
    where: {
      moderationStatus: "APPROVED",
      id: { notIn: saved.map((item) => item.listingId) },
    },
    include: cardInclude,
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    take: limit,
  });
  return rows.map(toListingCard);
}

export async function getNeighborhoodOptions(): Promise<Option[]> {
  const rows = await db.neighborhood.findMany({
    where: { status: "PUBLISHED" },
    select: { id: true, name: true, region: true },
    orderBy: { name: "asc" },
  });
  return rows.map((row) => ({ value: row.id, label: `${row.name}, ${row.region}` }));
}

export async function getNeighborhoodShowcase() {
  const rows = await db.neighborhood.findMany({
    where: { status: "PUBLISHED" },
    include: {
      _count: {
        select: { listings: { where: { moderationStatus: "APPROVED" } } },
      },
    },
    orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
    take: 6,
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    region: row.region,
    count: row._count.listings,
    avgPrice: row.avgPrice ? toNumber(row.avgPrice) : null,
    featured: row.isFeatured,
  }));
}

export async function getAdvisors(limit = 4) {
  return db.advisor.findMany({
    orderBy: { name: "asc" },
    take: limit,
    select: {
      id: true,
      name: true,
      title: true,
      photoUrl: true,
      phone: true,
      email: true,
      region: true,
    },
  });
}

export async function getPublicStats() {
  const [listings, neighborhoods, advisors] = await db.$transaction([
    db.listing.count({ where: { moderationStatus: "APPROVED" } }),
    db.neighborhood.count({ where: { status: "PUBLISHED" } }),
    db.advisor.count(),
  ]);
  return { listings, neighborhoods, advisors };
}

export async function getSellerListings(sellerId: string) {
  const rows = await db.listing.findMany({
    where: { sellerId },
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      amenities: { select: { name: true }, orderBy: { name: "asc" } },
      neighborhood: true,
      _count: {
        select: { offers: true, inquiries: true, viewings: true, savedBy: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    purpose: row.purpose,
    type: row.type,
    price: toNumber(row.price),
    beds: row.beds,
    baths: row.baths,
    areaSqFt: row.areaSqFt,
    lotSize: row.lotSize,
    estYear: row.estYear,
    hoa: row.hoa ? toNumber(row.hoa) : null,
    view: row.view,
    pool: row.pool,
    featured: row.featured,
    moderationStatus: row.moderationStatus,
    rejectionReason: row.rejectionReason,
    viewsCount: row.viewsCount,
    imageUrl: listingImageUrl(row.images[0]),
    amenities: row.amenities.map((amenity) => amenity.name),
    neighborhoodId: row.neighborhoodId,
    neighborhood: row.neighborhood?.name ?? null,
    region: row.neighborhood?.region ?? null,
    offers: row._count.offers,
    inquiries: row._count.inquiries,
    viewings: row._count.viewings,
    saved: row._count.savedBy,
    createdAt: row.createdAt.toISOString(),
  }));
}

export type SellerListing = Awaited<ReturnType<typeof getSellerListings>>[number];
