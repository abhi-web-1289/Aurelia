import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { loadSessionUser, readSessionToken } from "@/server/auth/session";
import { can, type AdminPermission } from "@/server/auth/permissions";
import type { SessionUser } from "@/lib/types";

function toSessionUser(user: Awaited<ReturnType<typeof loadSessionUser>>): SessionUser | null {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    adminRole: user.adminRole,
    avatarUrl: user.profile?.avatarUrl ?? null,
    roleTitle: user.profile?.roleTitle ?? null,
  };
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = await readSessionToken();
  if (!token) return null;
  const user = await loadSessionUser(token);
  return toSessionUser(user);
});

export function roleHome(role: string): string {
  if (role === "SELLER") return "/seller";
  if (role === "ADMIN") return "/admin";
  return "/buyer";
}

export async function requireUser(returnTo?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(returnTo ? `/login?returnUrl=${encodeURIComponent(returnTo)}` : "/login");
  }
  return user;
}

export async function requireRole(role: "BUYER" | "SELLER" | "ADMIN"): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== role) {
    redirect(roleHome(user.role));
  }
  return user;
}

export async function requireAdminPermission(permission: AdminPermission): Promise<SessionUser> {
  const user = await requireRole("ADMIN");
  if (!can(user.adminRole, permission)) {
    redirect("/admin?denied=1");
  }
  return user;
}

