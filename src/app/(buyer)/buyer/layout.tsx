import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { buyerNav } from "@/config/nav";
import { requireRole } from "@/server/auth/dal";
import { getShellData } from "@/server/queries/shell";

export default async function BuyerLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("BUYER");
  const shell = await getShellData(user);

  return (
    <AppShell user={user} nav={buyerNav} {...shell}>
      {children}
    </AppShell>
  );
}
