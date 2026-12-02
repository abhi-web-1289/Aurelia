import "server-only";
import { db } from "@/server/db";
import { rolesForPermission, type AdminPermission } from "@/server/auth/permissions";

type NotificationInput = {
  type: string;
  title: string;
  body: string;
  href?: string;
};

export async function notifyUser(userId: string, input: NotificationInput): Promise<void> {
  await db.notification.create({
    data: {
      userId,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href ?? null,
    },
  });
}

export async function notifyAdmins(
  permission: AdminPermission,
  input: NotificationInput,
): Promise<void> {
  const roles = rolesForPermission(permission);
  const admins = await db.user.findMany({
    where: {
      role: "ADMIN",
      status: "ACTIVE",
      adminRole: { in: roles },
    },
    select: { id: true },
  });

  if (admins.length === 0) return;

  await db.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href ?? null,
    })),
  });
}
