"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/dal";
import { viewingDecisionSchema, viewingSchema } from "@/lib/validators/viewing";
import { toFieldErrors } from "@/lib/validation";
import { notifyUser } from "@/server/notify";
import { writeAudit } from "@/server/audit";
import type { ActionState } from "@/lib/types";

export async function createViewingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("BUYER");
  const parsed = viewingSchema.safeParse({
    listingId: formData.get("listingId"),
    date: formData.get("date"),
    time: formData.get("time"),
    type: formData.get("type"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the tour form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const listing = await db.listing.findFirst({
    where: { id: parsed.data.listingId, moderationStatus: "APPROVED" },
    select: { id: true, title: true, sellerId: true },
  });
  if (!listing) return { ok: false, message: "This property is not available." };

  const start = new Date(`${parsed.data.date}T00:00:00`);
  const end = new Date(`${parsed.data.date}T23:59:59`);
  const conflict = await db.viewing.findFirst({
    where: {
      listingId: listing.id,
      date: { gte: start, lte: end },
      time: parsed.data.time,
      status: { in: ["PENDING", "CONFIRMED"] },
    },
  });
  if (conflict) {
    return { ok: false, message: "That slot is already booked. Choose another time." };
  }

  const viewing = await db.viewing.create({
    data: {
      buyerId: user.id,
      listingId: listing.id,
      date: start,
      time: parsed.data.time,
      type: parsed.data.type,
      notes: parsed.data.notes || null,
    },
  });

  await notifyUser(listing.sellerId, {
    type: "VIEWING_REQUESTED",
    title: "New viewing request",
    body: `${user.name} requested a tour of ${listing.title}.`,
    href: "/seller/viewings",
  });

  await writeAudit({
    actorId: user.id,
    action: "VIEWING_REQUESTED",
    module: "Viewings",
    target: listing.title,
    details: `Viewing ${viewing.id} requested.`,
  });

  revalidatePath("/buyer/viewings");
  revalidatePath("/buyer");
  revalidatePath("/seller/viewings");
  revalidatePath(`/properties/${listing.id}`);
  return { ok: true, message: "Tour requested. The seller will confirm shortly." };
}

export async function cancelViewingAction(formData: FormData): Promise<void> {
  const user = await requireRole("BUYER");
  const viewingId = formData.get("viewingId");
  if (typeof viewingId !== "string" || !viewingId) return;

  const viewing = await db.viewing.findFirst({
    where: { id: viewingId, buyerId: user.id },
    include: { listing: { select: { title: true, sellerId: true } } },
  });
  if (!viewing || !["PENDING", "CONFIRMED"].includes(viewing.status)) return;

  await db.viewing.update({ where: { id: viewing.id }, data: { status: "CANCELLED" } });
  await notifyUser(viewing.listing.sellerId, {
    type: "VIEWING_CANCELLED",
    title: "Viewing cancelled",
    body: `${user.name} cancelled the tour of ${viewing.listing.title}.`,
    href: "/seller/viewings",
  });

  revalidatePath("/buyer/viewings");
  revalidatePath("/buyer");
  revalidatePath("/seller/viewings");
}

export async function respondToViewingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const parsed = viewingDecisionSchema.safeParse({
    viewingId: formData.get("viewingId"),
    action: formData.get("action"),
    note: formData.get("note"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const viewing = await db.viewing.findFirst({
    where: { id: parsed.data.viewingId, listing: { sellerId: user.id } },
    include: { listing: { select: { title: true } }, buyer: { select: { id: true } } },
  });
  if (!viewing) return { ok: false, message: "Viewing not found." };

  const status =
    parsed.data.action === "confirm"
      ? "CONFIRMED"
      : parsed.data.action === "decline"
        ? "DECLINED"
        : parsed.data.action === "complete"
          ? "COMPLETED"
          : "CANCELLED";

  await db.viewing.update({
    where: { id: viewing.id },
    data: {
      status,
      notes: parsed.data.note
        ? `${viewing.notes ? `${viewing.notes}\n` : ""}Seller note: ${parsed.data.note}`
        : viewing.notes,
    },
  });

  await notifyUser(viewing.buyer.id, {
    type: `VIEWING_${status}`,
    title: `Viewing ${status.toLowerCase()}`,
    body: `Your tour of ${viewing.listing.title} is now ${status.toLowerCase()}.`,
    href: "/buyer/viewings",
  });

  await writeAudit({
    actorId: user.id,
    action: `VIEWING_${status}`,
    module: "Viewings",
    target: viewing.listing.title,
    details: `Viewing ${viewing.id} marked ${status}.`,
  });

  revalidatePath("/seller/viewings");
  revalidatePath("/seller");
  revalidatePath("/buyer/viewings");
  return { ok: true, message: `Viewing ${status.toLowerCase()}.` };
}
