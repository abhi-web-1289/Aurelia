"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SidebarContent } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { MobileDrawer } from "@/components/layout/mobile-drawer";
import { useUiStore } from "@/stores/ui";
import type { NavSection, SessionUser } from "@/lib/types";

type NotificationItem = {
  id: string;
  title: string;
  body: string;
  href: string | null;
  read: boolean;
  createdAt: string;
};

function pageTitle(pathname: string, nav: NavSection[]): string {
  const items = nav.flatMap((section) => section.items);
  const match = items
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match?.label ?? "Dashboard";
}

export function AppShell({
  user,
  nav,
  badges,
  notifications,
  unreadNotifications,
  unreadMessages,
  variant = "light",
  children,
}: {
  user: SessionUser;
  nav: NavSection[];
  badges?: Record<string, number>;
  notifications: NotificationItem[];
  unreadNotifications: number;
  unreadMessages: number;
  variant?: "light" | "dark";
  children: ReactNode;
}) {
  const pathname = usePathname();
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen);

  return (
    <div className="flex min-h-screen bg-surface">
      <div className="sticky top-0 hidden h-screen lg:block">
        <SidebarContent user={user} nav={nav} badges={badges} variant={variant} />
      </div>

      <MobileDrawer>
        <SidebarContent
          user={user}
          nav={nav}
          badges={badges}
          variant={variant}
          onNavigate={() => setMobileNavOpen(false)}
          onClose={() => setMobileNavOpen(false)}
        />
      </MobileDrawer>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={pageTitle(pathname, nav)}
          user={user}
          notifications={notifications}
          unreadNotifications={unreadNotifications}
          unreadMessages={unreadMessages}
          variant={variant}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
