"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/dal";
import { offerDecisionSchema, offerSchema } from "@/lib/validators/offer";
import { toFieldErrors } from "@/lib/validation";
import { notifyUser } from "@/server/notify";
import { writeAudit } from "@/server/audit";
import type { ActionState } from "@/lib/types";

export async function createOfferAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("BUYER");

  const parsed = offerSchema.safeParse({
    listingId: formData.get("listingId"),
    kind: formData.get("kind"),
    amount: formData.get("amount"),
    deposit: formData.get("deposit"),
    contingencyDays: formData.get("contingencyDays"),
    closingTimeline: formData.get("closingTimeline"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the offer form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const listing = await db.listing.findFirst({
    where: { id: parsed.data.listingId, moderationStatus: "APPROVED" },
    select: { id: true, title: true, sellerId: true, price: true },
  });
  if (!listing) return { ok: false, message: "This property is not available." };

  const active = await db.offer.findFirst({
    where: {
      buyerId: user.id,
      listingId: listing.id,
      status: { in: ["PENDING", "COUNTERED"] },
    },
  });
  if (active) {
    return {
      ok: false,
      message: "You already have an active offer on this property. Withdraw it before submitting another.",
    };
  }

  const offer = await db.offer.create({
    data: {
      buyerId: user.id,
      listingId: listing.id,
      kind: parsed.data.kind,
      amount: parsed.data.amount,
      deposit: parsed.data.deposit,
      contingencyDays: parsed.data.contingencyDays,
      closingTimeline: parsed.data.closingTimeline || null,
      notes: parsed.data.notes || null,
      events: {
        create: {
          actorId: user.id,
          type: "SUBMITTED",
          amount: parsed.data.amount,
          note: parsed.data.notes || null,
        },
      },
    },
  });

  await notifyUser(listing.sellerId, {
    type: "OFFER_RECEIVED",
    title: "New offer received",
    body: `${user.name} submitted an offer on ${listing.title}.`,
    href: "/seller/offers",
  });

  await writeAudit({
    actorId: user.id,
    action: "OFFER_SUBMITTED",
    module: "Offers",
    target: listing.title,
    details: `Offer ${offer.id} submitted.`,
  });

  revalidatePath("/buyer/offers");
  revalidatePath("/buyer");
  revalidatePath("/seller/offers");
  revalidatePath(`/properties/${listing.id}`);
  return { ok: true, message: "Your offer has been submitted to the seller." };
}

export async function withdrawOfferAction(formData: FormData): Promise<void> {
  const user = await requireRole("BUYER");
  const offerId = formData.get("offerId");
  if (typeof offerId !== "string" || !offerId) return;

  const offer = await db.offer.findFirst({
    where: { id: offerId, buyerId: user.id },
    include: { listing: { select: { title: true, sellerId: true } } },
  });
  if (!offer || !["PENDING", "COUNTERED"].includes(offer.status)) return;

  await db.$transaction([
    db.offer.update({ where: { id: offer.id }, data: { status: "WITHDRAWN" } }),
    db.offerEvent.create({
      data: { offerId: offer.id, actorId: user.id, type: "WITHDRAWN" },
    }),
  ]);

  await notifyUser(offer.listing.sellerId, {
    type: "OFFER_WITHDRAWN",
    title: "Offer withdrawn",
    body: `${user.name} withdrew their offer on ${offer.listing.title}.`,
    href: "/seller/offers",
  });

  revalidatePath("/buyer/offers");
  revalidatePath("/seller/offers");
}

export async function respondToOfferAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const parsed = offerDecisionSchema.safeParse({
    offerId: formData.get("offerId"),
    action: formData.get("action"),
    counterAmount: formData.get("counterAmount"),
    note: formData.get("note"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the decision form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const offer = await db.offer.findFirst({
    where: { id: parsed.data.offerId, listing: { sellerId: user.id } },
    include: { listing: { select: { title: true } }, buyer: { select: { id: true, name: true } } },
  });
  if (!offer) return { ok: false, message: "Offer not found." };
  if (!["PENDING", "COUNTERED"].includes(offer.status)) {
    return { ok: false, message: "This offer has already been closed." };
  }

  const note = parsed.data.note || null;

  if (parsed.data.action === "counter" && !parsed.data.counterAmount) {
    return { ok: false, message: "Enter a counter amount." };
  }

  const status =
    parsed.data.action === "accept"
      ? "ACCEPTED"
      : parsed.data.action === "reject"
        ? "REJECTED"
        : "COUNTERED";

  await db.$transaction([
    db.offer.update({ where: { id: offer.id }, data: { status } }),
    db.offerEvent.create({
      data: {
        offerId: offer.id,
        actorId: user.id,
        type:
          parsed.data.action === "accept"
            ? "ACCEPTED"
            : parsed.data.action === "reject"
              ? "REJECTED"
              : "COUNTERED",
        amount: parsed.data.action === "counter" ? parsed.data.counterAmount : offer.amount,
        note,
      },
    }),
  ]);

  await notifyUser(offer.buyer.id, {
    type: `OFFER_${status}`,
    title:
      parsed.data.action === "accept"
        ? "Offer accepted"
        : parsed.data.action === "reject"
          ? "Offer declined"
          : "Counter-offer received",
    body:
      parsed.data.action === "counter"
        ? `${user.name} countered your offer on ${offer.listing.title}.`
        : `${user.name} ${parsed.data.action === "accept" ? "accepted" : "declined"} your offer on ${offer.listing.title}.`,
    href: "/buyer/offers",
  });

  await writeAudit({
    actorId: user.id,
    action: `OFFER_${status}`,
    module: "Offers",
    target: offer.listing.title,
    details: `Offer ${offer.id} marked ${status}.`,
  });

  revalidatePath("/seller/offers");
  revalidatePath("/seller");
  revalidatePath("/buyer/offers");
  return {
    ok: true,
    message:
      parsed.data.action === "accept"
        ? "Offer accepted."
        : parsed.data.action === "reject"
          ? "Offer declined."
          : "Counter-offer sent.",
  };
}
