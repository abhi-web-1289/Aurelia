import "server-only";
import { headers } from "next/headers";
import { db } from "@/server/db";

type AuditInput = {
  actorId: string | null;
  action: string;
  module: string;
  target?: string | null;
  details?: string | null;
};

export async function writeAudit(input: AuditInput): Promise<void> {
  let ip: string | null = null;
  try {
    const requestHeaders = await headers();
    ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  } catch {
    ip = null;
  }

  await db.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      module: input.module,
      target: input.target ?? null,
      details: input.details ?? null,
      ip,
    },
  });
}
