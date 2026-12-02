import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { sellerNav } from "@/config/nav";
import { requireRole } from "@/server/auth/dal";
import { getShellData } from "@/server/queries/shell";

export default async function SellerLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("SELLER");
  const shell = await getShellData(user);

  return (
    <AppShell user={user} nav={sellerNav} {...shell}>
      {children}
    </AppShell>
  );
}
