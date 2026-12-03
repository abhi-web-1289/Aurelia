"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Building2,
  Calendar,
  CreditCard,
  FileText,
  Flag,
  Headphones,
  Heart,
  Inbox,
  LayoutDashboard,
  Map,
  Megaphone,
  MessageSquare,
  Scale,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/server/actions/auth";
import { Avatar } from "@/components/ui/avatar";
import type { NavSection, SessionUser } from "@/lib/types";

const icons: Record<string, LucideIcon> = {
  LayoutDashboard,
  Heart,
  MessageSquare,
  Calendar,
  FileText,
  User,
  Search,
  Building2,
  Inbox,
  ShieldCheck,
  Users,
  CreditCard,
  Map,
  BarChart3,
  Megaphone,
  Settings,
  ScrollText,
  Flag,
  Scale,
  Headphones,
};

function isActive(pathname: string, href: string) {
  if (href === "/buyer" || href === "/seller" || href === "/admin")
    return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarContent({
  user,
  nav,
  badges = {},
  variant = "light",
  onNavigate,
  onClose,
}: {
  user: SessionUser;
  nav: NavSection[];
  badges?: Record<string, number>;
  variant?: "light" | "dark";
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const dark = variant === "dark";

  return (
    <aside
      className={cn(
        "flex h-full w-[280px] shrink-0 flex-col border-r",
        dark
          ? "border-white/10 bg-deep-black text-white"
          : "border-outline-variant bg-white",
      )}
    >
      <div
        className={cn(
          "flex h-[72px] items-center justify-between border-b px-6",
          dark ? "border-white/10" : "border-outline-variant",
        )}
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 font-display text-2xl"
          onClick={onNavigate}
        >
          <span
            className="inline-block size-2 rotate-45 bg-tertiary"
            aria-hidden
          />
          EstateX
        </Link>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className={cn(
              "grid size-8 place-items-center rounded-full border transition-colors lg:hidden",
              dark
                ? "border-white/20 text-white/70 hover:text-white"
                : "border-outline-variant text-secondary hover:text-primary",
            )}
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      <div
        className={cn(
          "flex items-center gap-3 border-b px-6 py-5",
          dark
            ? "border-white/10 bg-white/[0.03]"
            : "border-outline-variant bg-surface-container-low",
        )}
      >
        <Avatar name={user.name} src={user.avatarUrl} size={44} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p
            className={cn(
              "mt-0.5 truncate text-[0.62rem] font-semibold uppercase tracking-[0.12em]",
              dark ? "text-tertiary" : "text-tertiary",
            )}
          >
            {user.roleTitle ??
              (user.role === "ADMIN"
                ? user.adminRole?.replaceAll("_", " ")
                : user.role)}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
        {nav.map((section) => (
          <div key={section.title}>
            <p
              className={cn(
                "px-3 pb-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.18em]",
                dark ? "text-white/40" : "text-secondary/80",
              )}
            >
              {section.title}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = icons[item.icon] ?? LayoutDashboard;
                const active = isActive(pathname, item.href);
                const badge = badges[item.href];
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.8rem] font-medium transition-colors",
                      active
                        ? dark
                          ? "bg-white/10 text-white"
                          : "bg-primary text-surface"
                        : dark
                          ? "text-white/65 hover:bg-white/5 hover:text-white"
                          : "text-secondary hover:bg-surface-container-low hover:text-primary",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-[18px] shrink-0",
                        active && dark
                          ? "text-tertiary"
                          : active
                            ? "text-tertiary"
                            : "",
                      )}
                      strokeWidth={1.8}
                    />
                    <span className="flex-1">{item.label}</span>
                    {badge ? (
                      <span
                        className={cn(
                          "grid min-w-5 place-items-center rounded-full px-1.5 py-0.5 text-[0.6rem] font-semibold",
                          active
                            ? dark
                              ? "bg-tertiary text-white"
                              : "bg-tertiary text-white"
                            : dark
                              ? "bg-white/10 text-white/80"
                              : "bg-surface-container text-secondary",
                        )}
                      >
                        {badge > 99 ? "99+" : badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div
        className={cn(
          "border-t px-5 py-4",
          dark ? "border-white/10" : "border-outline-variant",
        )}
      >
        <div className="mb-2 flex items-center justify-between text-[0.68rem] text-secondary">
          <span>Signed in as</span>
          <strong
            className={cn(
              "capitalize",
              dark ? "text-white/80" : "text-primary",
            )}
          >
            {user.role.toLowerCase()}
          </strong>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className={cn(
              "w-full rounded-full border px-4 py-2 text-[0.66rem] font-medium uppercase tracking-[0.14em] transition-colors",
              dark
                ? "border-white/15 text-white/70 hover:border-white/40 hover:text-white"
                : "border-outline-variant text-secondary hover:border-primary hover:text-primary",
            )}
          >
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
