"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { SessionUser } from "@/lib/types";

const links = [
  { label: "Properties", href: "/properties" },
  { label: "Featured", href: "/#listings" },
  { label: "About", href: "/#about" },
  { label: "Advisors", href: "/#advisors" },
];

function portalHref(role: string): string {
  if (role === "SELLER") return "/seller";
  if (role === "ADMIN") return "/admin";
  return "/buyer";
}

export function SiteHeader({ user }: { user: SessionUser | null }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-[72px] w-full max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <Link
          href="/"
          className="flex items-center gap-3 font-display text-2xl tracking-tight"
        >
          <span
            className="inline-block size-2 rotate-45 bg-tertiary"
            aria-hidden
          />
          EstateX
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-secondary lg:flex"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-primary"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <Link
              href={portalHref(user.role)}
              className="hidden items-center gap-2 rounded-full border border-outline-variant bg-white/70 py-1.5 pl-1.5 pr-4 text-[0.68rem] font-semibold uppercase tracking-[0.14em] transition-colors hover:border-tertiary sm:inline-flex"
            >
              <Avatar name={user.name} src={user.avatarUrl} size={28} />
              {user.name.split(" ")[0]}
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-full border border-outline-variant bg-white/70 px-5 py-2.5 text-[0.68rem] font-semibold uppercase tracking-[0.14em] transition-colors hover:border-primary sm:inline-flex"
            >
              Client portal
            </Link>
          )}

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="grid size-9 place-items-center rounded-full border border-outline-variant text-secondary transition-colors hover:border-primary hover:text-primary lg:hidden"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-outline-variant bg-surface lg:hidden">
          <nav
            aria-label="Mobile"
            className="mx-auto grid w-full max-w-[1400px] gap-1 px-5 py-4 sm:px-8"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-secondary transition-colors hover:bg-surface-container hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
            {user ? (
              <Link
                href={portalHref(user.role)}
                onClick={() => setOpen(false)}
                className="mt-2 rounded-xl bg-primary px-3 py-2.5 text-center text-sm font-semibold text-surface"
              >
                Open my portal
              </Link>
            ) : (
              <div className="mt-2 grid gap-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-primary px-3 py-2.5 text-center text-sm font-semibold text-surface"
                >
                  Client portal
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-outline-variant px-3 py-2.5 text-center text-sm font-semibold text-primary"
                >
                  Create account
                </Link>
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
