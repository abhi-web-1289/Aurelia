"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/dal";

export async function toggleSavedAction(formData: FormData): Promise<void> {
  const user = await requireRole("BUYER");
  const listingId = formData.get("listingId");
  if (typeof listingId !== "string" || !listingId) return;

  const existing = await db.savedListing.findUnique({
    where: { userId_listingId: { userId: user.id, listingId } },
  });

  if (existing) {
    await db.savedListing.delete({
      where: { userId_listingId: { userId: user.id, listingId } },
    });
  } else {
    const listing = await db.listing.findFirst({
      where: { id: listingId, moderationStatus: "APPROVED" },
      select: { id: true },
    });
    if (!listing) return;
    await db.savedListing.create({ data: { userId: user.id, listingId } });
  }

  revalidatePath("/buyer/favorites");
  revalidatePath("/buyer");
  revalidatePath("/properties");
  revalidatePath(`/properties/${listingId}`);
}
