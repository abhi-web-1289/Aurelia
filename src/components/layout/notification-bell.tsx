"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/format";
import { markNotificationsReadAction } from "@/server/actions/messages";

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  href: string | null;
  read: boolean;
  createdAt: string;
};

export function NotificationBell({
  notifications,
  unread,
}: {
  notifications: NotificationItem[];
  unread: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative grid size-9 place-items-center rounded-full border border-outline-variant text-secondary transition-colors hover:border-primary hover:text-primary"
      >
        <Bell className="size-4" />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-tertiary px-1 text-[0.55rem] font-bold leading-4 text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-11 z-50 w-[min(88vw,360px)] overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-float">
            <div className="flex items-center justify-between border-b border-outline-variant px-4 py-3">
              <p className="text-sm font-semibold">Notifications</p>
              {unread > 0 ? (
                <form action={markNotificationsReadAction}>
                  <button
                    type="submit"
                    className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-tertiary hover:underline"
                  >
                    Mark all read
                  </button>
                </form>
              ) : null}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-secondary">
                  You have no notifications yet.
                </p>
              ) : (
                notifications.map((notification) => {
                  const content = (
                    <div
                      className={cn(
                        "border-b border-outline-variant/70 px-4 py-3 transition-colors hover:bg-surface-container-low",
                        !notification.read && "bg-tertiary-light/40",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-xs font-semibold text-on-surface">{notification.title}</p>
                        <span className="shrink-0 text-[0.6rem] text-secondary">
                          {timeAgo(notification.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-[0.72rem] leading-relaxed text-secondary">
                        {notification.body}
                      </p>
                    </div>
                  );
                  return notification.href ? (
                    <Link
                      key={notification.id}
                      href={notification.href}
                      onClick={() => setOpen(false)}
                      className="block"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div key={notification.id}>{content}</div>
                  );
                })
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
