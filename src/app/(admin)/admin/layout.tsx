import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { adminNav } from "@/config/nav";
import { requireRole } from "@/server/auth/dal";
import { can, type AdminPermission } from "@/server/auth/permissions";
import { getShellData } from "@/server/queries/shell";
import type { NavSection } from "@/lib/types";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("ADMIN");
  const shell = await getShellData(user);

  const nav: NavSection[] = adminNav
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => !item.permission || can(user.adminRole, item.permission as AdminPermission),
      ),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <AppShell user={user} nav={nav} variant="dark" {...shell}>
      {children}
    </AppShell>
  );
}
