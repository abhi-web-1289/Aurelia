"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { NotificationBell } from "@/components/layout/notification-bell";
import { useUiStore } from "@/stores/ui";
import type { SessionUser } from "@/lib/types";

export function Topbar({
  title,
  user,
  notifications,
  unreadNotifications,
  unreadMessages,
  variant = "light",
}: {
  title: string;
  user: SessionUser;
  notifications: {
    id: string;
    title: string;
    body: string;
    href: string | null;
    read: boolean;
    createdAt: string;
  }[];
  unreadNotifications: number;
  unreadMessages: number;
  variant?: "light" | "dark";
}) {
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen);

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-outline-variant bg-surface/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation"
          className="grid size-9 place-items-center rounded-full border border-outline-variant text-secondary transition-colors hover:border-primary hover:text-primary lg:hidden"
        >
          <Menu className="size-4" />
        </button>
        <h1 className="truncate font-display text-xl sm:text-2xl">{title}</h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {variant === "dark" ? (
          <span className="hidden rounded-full border border-outline-variant px-3 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-secondary sm:inline-flex">
            {user.adminRole?.replaceAll("_", " ") ?? "Admin"}
          </span>
        ) : null}

        {user.role !== "ADMIN" ? (
          <Link
            href={user.role === "SELLER" ? "/seller/inquiries" : "/buyer/messages"}
            className="relative hidden size-9 place-items-center rounded-full border border-outline-variant text-secondary transition-colors hover:border-primary hover:text-primary sm:grid"
            aria-label="Messages"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
            {unreadMessages > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-tertiary px-1 text-[0.55rem] font-bold leading-4 text-white">
                {unreadMessages > 9 ? "9+" : unreadMessages}
              </span>
            ) : null}
          </Link>
        ) : null}

        <NotificationBell notifications={notifications} unread={unreadNotifications} />

        <Link
          href={
            user.role === "ADMIN"
              ? "/admin/support"
              : user.role === "SELLER"
                ? "/seller/profile"
                : "/buyer/profile"
          }
          title={user.name}
          className="flex items-center gap-2"
        >
          <Avatar name={user.name} src={user.avatarUrl} size={34} />
        </Link>
      </div>
    </header>
  );
}
