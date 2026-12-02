import "server-only";
import { db } from "@/server/db";

export async function getNotifications(userId: string, limit = 12) {
  const rows = await db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return rows.map((notification) => ({
    id: notification.id,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    href: notification.href,
    read: Boolean(notification.readAt),
    createdAt: notification.createdAt.toISOString(),
  }));
}

export async function getUnreadNotificationCount(userId: string) {
  return db.notification.count({ where: { userId, readAt: null } });
}
