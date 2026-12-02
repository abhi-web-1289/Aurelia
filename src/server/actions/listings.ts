"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/dal";
import { listingSchema } from "@/lib/validators/listing";
import { toFieldErrors } from "@/lib/validation";
import { storeFile, validateFile } from "@/server/files";
import { writeAudit } from "@/server/audit";
import type { ActionState } from "@/lib/types";

function parseList(value: string | null | undefined): string[] {
  if (!value) return [];
  return Array.from(
    new Set(
      value
        .split(/[\n,]/)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
}

function readImages(formData: FormData): { urls: string[]; files: File[] } {
  const urls = parseList(formData.get("imageUrls")?.toString());
  const files = formData
    .getAll("images")
    .filter((value): value is File => value instanceof File && value.size > 0);
  return { urls, files };
}

export async function createListingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("SELLER");

  const parsed = listingSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    purpose: formData.get("purpose"),
    type: formData.get("type"),
    price: formData.get("price"),
    neighborhoodId: formData.get("neighborhoodId"),
    beds: formData.get("beds"),
    baths: formData.get("baths"),
    areaSqFt: formData.get("areaSqFt"),
    lotSize: formData.get("lotSize"),
    estYear: formData.get("estYear"),
    hoa: formData.get("hoa"),
    view: formData.get("view"),
    pool: formData.get("pool"),
    amenities: formData.get("amenities"),
    imageUrls: formData.get("imageUrls"),
    submitForReview: formData.get("submitForReview"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const { urls, files } = readImages(formData);
  if (urls.length + files.length > 8) {
    return { ok: false, message: "Add at most 8 images." };
  }
  for (const file of files) {
    const validation = validateFile(file, "image");
    if (!validation.ok) return { ok: false, message: validation.error };
  }

  const storedFiles: { id: string; mimeType: string; sizeBytes: number }[] = [];
  for (const file of files) {
    storedFiles.push(await storeFile({ file, ownerId: user.id, kind: "LISTING_IMAGE", isPrivate: false }));
  }

  const images = [
    ...urls.map((url, index) => ({ url, sortOrder: index, alt: parsed.data.title })),
    ...storedFiles.map((file, index) => ({
      fileId: file.id,
      sortOrder: urls.length + index,
      alt: parsed.data.title,
    })),
  ];

  const listing = await db.listing.create({
    data: {
      sellerId: user.id,
      title: parsed.data.title,
      description: parsed.data.description,
      purpose: parsed.data.purpose,
      type: parsed.data.type,
      price: parsed.data.price,
      neighborhoodId: parsed.data.neighborhoodId || null,
      beds: parsed.data.beds,
      baths: parsed.data.baths,
      areaSqFt: parsed.data.areaSqFt,
      lotSize: parsed.data.lotSize || null,
      estYear: parsed.data.estYear,
      hoa: parsed.data.hoa,
      view: parsed.data.view || null,
      pool: parsed.data.pool,
      moderationStatus: parsed.data.submitForReview ? "PENDING" : "DRAFT",
      images: images.length > 0 ? { create: images } : undefined,
      amenities: parseList(parsed.data.amenities).length
        ? { create: parseList(parsed.data.amenities).map((name) => ({ name })) }
        : undefined,
    },
  });

  await writeAudit({
    actorId: user.id,
    action: parsed.data.submitForReview ? "LISTING_SUBMITTED" : "LISTING_DRAFTED",
    module: "Listings",
    target: listing.title,
    details: `Listing ${listing.id} created by seller.`,
  });

  revalidatePath("/seller/listings");
  revalidatePath("/seller");
  return { ok: true, message: parsed.data.submitForReview ? "Listing submitted for review." : "Draft saved." };
}

export async function updateListingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const id = formData.get("id");
  if (typeof id !== "string" || !id) return { ok: false, message: "Missing listing." };

  const existing = await db.listing.findFirst({
    where: { id, sellerId: user.id },
    include: { images: true },
  });
  if (!existing) return { ok: false, message: "Listing not found." };

  const parsed = listingSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    purpose: formData.get("purpose"),
    type: formData.get("type"),
    price: formData.get("price"),
    neighborhoodId: formData.get("neighborhoodId"),
    beds: formData.get("beds"),
    baths: formData.get("baths"),
    areaSqFt: formData.get("areaSqFt"),
    lotSize: formData.get("lotSize"),
    estYear: formData.get("estYear"),
    hoa: formData.get("hoa"),
    view: formData.get("view"),
    pool: formData.get("pool"),
    amenities: formData.get("amenities"),
    imageUrls: formData.get("imageUrls"),
    submitForReview: formData.get("submitForReview"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const { urls, files } = readImages(formData);
  if (existing.images.length + urls.length + files.length > 8) {
    return { ok: false, message: "A listing can have at most 8 images." };
  }
  for (const file of files) {
    const validation = validateFile(file, "image");
    if (!validation.ok) return { ok: false, message: validation.error };
  }

  const storedFiles: { id: string; mimeType: string; sizeBytes: number }[] = [];
  for (const file of files) {
    storedFiles.push(await storeFile({ file, ownerId: user.id, kind: "LISTING_IMAGE", isPrivate: false }));
  }

  const startOrder = existing.images.length;
  const status =
    parsed.data.submitForReview ||
    ["APPROVED", "REJECTED", "CHANGES_REQUESTED"].includes(existing.moderationStatus)
      ? "PENDING"
      : existing.moderationStatus;

  await db.$transaction([
    db.listing.update({
      where: { id },
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        purpose: parsed.data.purpose,
        type: parsed.data.type,
        price: parsed.data.price,
        neighborhoodId: parsed.data.neighborhoodId || null,
        beds: parsed.data.beds,
        baths: parsed.data.baths,
        areaSqFt: parsed.data.areaSqFt,
        lotSize: parsed.data.lotSize || null,
        estYear: parsed.data.estYear,
        hoa: parsed.data.hoa,
        view: parsed.data.view || null,
        pool: parsed.data.pool,
        moderationStatus: status,
        rejectionReason: null,
      },
    }),
    db.listingAmenity.deleteMany({ where: { listingId: id } }),
    ...(parseList(parsed.data.amenities).length
      ? [
          db.listingAmenity.createMany({
            data: parseList(parsed.data.amenities).map((name) => ({ listingId: id, name })),
          }),
        ]
      : []),
    ...(urls.length
      ? [
          db.listingImage.createMany({
            data: urls.map((url, index) => ({
              listingId: id,
              url,
              sortOrder: startOrder + index,
              alt: parsed.data.title,
            })),
          }),
        ]
      : []),
    ...(storedFiles.length
      ? [
          db.listingImage.createMany({
            data: storedFiles.map((file, index) => ({
              listingId: id,
              fileId: file.id,
              sortOrder: startOrder + urls.length + index,
              alt: parsed.data.title,
            })),
          }),
        ]
      : []),
  ]);

  await writeAudit({
    actorId: user.id,
    action: "LISTING_UPDATED",
    module: "Listings",
    target: parsed.data.title,
    details: `Listing ${id} updated; status ${status}.`,
  });

  revalidatePath("/seller/listings");
  revalidatePath("/seller");
  revalidatePath("/admin/moderation");
  revalidatePath(`/properties/${id}`);
  return { ok: true, message: status === "PENDING" ? "Changes saved and sent for review." : "Listing updated." };
}

export async function deleteListingAction(formData: FormData): Promise<void> {
  const user = await requireRole("SELLER");
  const id = formData.get("id");
  if (typeof id !== "string" || !id) return;

  const listing = await db.listing.findFirst({ where: { id, sellerId: user.id } });
  if (!listing) return;

  await db.listing.delete({ where: { id } });
  await writeAudit({
    actorId: user.id,
    action: "LISTING_DELETED",
    module: "Listings",
    target: listing.title,
    details: `Listing ${id} deleted by seller.`,
  });

  revalidatePath("/seller/listings");
  revalidatePath("/seller");
  revalidatePath("/properties");
}

export async function submitListingAction(formData: FormData): Promise<void> {
  const user = await requireRole("SELLER");
  const id = formData.get("id");
  if (typeof id !== "string" || !id) return;

  const listing = await db.listing.findFirst({ where: { id, sellerId: user.id } });
  if (!listing) return;

  await db.listing.update({
    where: { id },
    data: { moderationStatus: "PENDING", rejectionReason: null },
  });
  await writeAudit({
    actorId: user.id,
    action: "LISTING_SUBMITTED",
    module: "Listings",
    target: listing.title,
    details: `Listing ${id} submitted for review.`,
  });

  revalidatePath("/seller/listings");
  revalidatePath("/admin/moderation");
}
