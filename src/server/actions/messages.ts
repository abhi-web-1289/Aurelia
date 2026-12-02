"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { getCurrentUser, requireRole } from "@/server/auth/dal";
import { messageSchema } from "@/lib/validators/inquiry";
import { toFieldErrors } from "@/lib/validation";
import { notifyUser } from "@/server/notify";
import type { ActionState } from "@/lib/types";

export async function sendMessageAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in to send messages." };

  const parsed = messageSchema.safeParse({
    conversationId: formData.get("conversationId"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Write a message.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const conversation = await db.conversation.findFirst({
    where: {
      id: parsed.data.conversationId,
      OR: [{ buyerId: user.id }, { participantId: user.id }],
    },
    include: { buyer: { select: { id: true, name: true } }, participant: { select: { id: true, name: true } } },
  });
  if (!conversation) return { ok: false, message: "Conversation not found." };

  await db.$transaction([
    db.message.create({
      data: {
        conversationId: conversation.id,
        senderId: user.id,
        body: parsed.data.body,
      },
    }),
    db.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    }),
  ]);

  const otherId =
    conversation.buyerId === user.id ? conversation.participantId : conversation.buyerId;

  await notifyUser(otherId, {
    type: "MESSAGE_RECEIVED",
    title: "New message",
    body: `${user.name} sent you a message.`,
    href: user.role === "BUYER" ? "/seller/inquiries" : "/buyer/messages",
  });

  revalidatePath("/buyer/messages");
  revalidatePath("/buyer");
  return { ok: true };
}

export async function startConversationAction(formData: FormData): Promise<void> {
  const user = await requireRole("BUYER");
  const listingId = formData.get("listingId");
  const message = formData.get("message");
  if (typeof listingId !== "string" || !listingId) return;

  const listing = await db.listing.findFirst({
    where: { id: listingId, moderationStatus: "APPROVED" },
    select: { id: true, title: true, sellerId: true, advisorId: true },
  });
  if (!listing) return;

  let conversation = await db.conversation.findFirst({
    where: {
      buyerId: user.id,
      participantId: listing.sellerId,
      listingId: listing.id,
    },
  });

  if (!conversation) {
    conversation = await db.conversation.create({
      data: {
        buyerId: user.id,
        participantId: listing.sellerId,
        advisorId: listing.advisorId,
        listingId: listing.id,
      },
    });
  }

  if (typeof message === "string" && message.trim()) {
    await db.message.create({
      data: {
        conversationId: conversation.id,
        senderId: user.id,
        body: message.trim(),
      },
    });
    await db.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });
    await notifyUser(listing.sellerId, {
      type: "MESSAGE_RECEIVED",
      title: "New message",
      body: `${user.name} messaged you about ${listing.title}.`,
      href: "/seller/inquiries",
    });
  }

  revalidatePath("/buyer/messages");
  redirect(`/buyer/messages?c=${conversation.id}`);
}

export async function markNotificationsReadAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await db.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/buyer");
  revalidatePath("/seller");
  revalidatePath("/admin");
}
