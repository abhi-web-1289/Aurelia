import "server-only";
import { db } from "@/server/db";
import { initials } from "@/lib/format";

export async function getConversations(userId: string) {
  const rows = await db.conversation.findMany({
    where: {
      OR: [{ buyerId: userId }, { participantId: userId }],
    },
    include: {
      buyer: { select: { id: true, name: true, profile: { select: { avatarUrl: true, roleTitle: true } } } },
      participant: {
        select: { id: true, name: true, profile: { select: { avatarUrl: true, roleTitle: true } } },
      },
      advisor: { select: { id: true, name: true, title: true, photoUrl: true } },
      listing: { select: { id: true, title: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      _count: {
        select: {
          messages: { where: { readAt: null, senderId: { not: userId } } },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return rows.map((conversation) => {
    const isBuyer = conversation.buyerId === userId;
    const counterpart = isBuyer ? conversation.participant : conversation.buyer;
    const last = conversation.messages[0];
    return {
      id: conversation.id,
      counterpart: {
        id: counterpart.id,
        name: counterpart.name,
        roleTitle: counterpart.profile?.roleTitle ?? null,
        avatarUrl: counterpart.profile?.avatarUrl ?? null,
        initials: initials(counterpart.name),
      },
      advisor: conversation.advisor,
      listing: conversation.listing,
      unread: conversation._count.messages,
      lastMessage: last?.body ?? "No messages yet",
      lastMessageAt: last?.createdAt.toISOString() ?? conversation.createdAt.toISOString(),
      lastMessageFromMe: last?.senderId === userId,
    };
  });
}

export async function getConversationDetail(conversationId: string, userId: string) {
  const conversation = await db.conversation.findFirst({
    where: {
      id: conversationId,
      OR: [{ buyerId: userId }, { participantId: userId }],
    },
    include: {
      buyer: { select: { id: true, name: true, profile: { select: { avatarUrl: true, roleTitle: true } } } },
      participant: {
        select: { id: true, name: true, profile: { select: { avatarUrl: true, roleTitle: true } } },
      },
      advisor: { select: { id: true, name: true, title: true, photoUrl: true } },
      listing: { select: { id: true, title: true } },
      messages: {
        orderBy: { createdAt: "asc" },
        include: { sender: { select: { id: true, name: true } } },
      },
    },
  });

  if (!conversation) return null;

  const isBuyer = conversation.buyerId === userId;
  const counterpart = isBuyer ? conversation.participant : conversation.buyer;

  return {
    id: conversation.id,
    counterpart: {
      id: counterpart.id,
      name: counterpart.name,
      roleTitle: counterpart.profile?.roleTitle ?? null,
      avatarUrl: counterpart.profile?.avatarUrl ?? null,
      initials: initials(counterpart.name),
    },
    advisor: conversation.advisor,
    listing: conversation.listing,
    messages: conversation.messages.map((message) => ({
      id: message.id,
      body: message.body,
      createdAt: message.createdAt.toISOString(),
      mine: message.senderId === userId,
      senderName: message.sender.name,
    })),
  };
}

export async function markConversationRead(conversationId: string, userId: string) {
  await db.message.updateMany({
    where: {
      conversationId,
      senderId: { not: userId },
      readAt: null,
    },
    data: { readAt: new Date() },
  });
}

export async function getUnreadMessageCount(userId: string) {
  return db.message.count({
    where: {
      readAt: null,
      senderId: { not: userId },
      conversation: {
        OR: [{ buyerId: userId }, { participantId: userId }],
      },
    },
  });
}
