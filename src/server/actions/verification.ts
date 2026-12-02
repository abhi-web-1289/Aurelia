"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/dal";
import { verificationSchema } from "@/lib/validators/profile";
import { toFieldErrors } from "@/lib/validation";
import { storeFile, validateFile } from "@/server/files";
import { notifyAdmins } from "@/server/notify";
import { writeAudit } from "@/server/audit";
import type { ActionState } from "@/lib/types";

export async function submitKycAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const parsed = verificationSchema.safeParse({
    idType: formData.get("idType"),
    idNumberMasked: formData.get("idNumberMasked"),
    ownershipDocType: formData.get("ownershipDocType"),
    propertyAddress: formData.get("propertyAddress"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const pending = await db.kycSubmission.findFirst({
    where: { userId: user.id, status: "PENDING" },
  });
  if (pending) {
    return { ok: false, message: "You already have a verification submission awaiting review." };
  }

  const document = formData.get("document");
  let storedDocument: { id: string; mimeType: string; sizeBytes: number } | null = null;

  if (document instanceof File && document.size > 0) {
    const validation = validateFile(document, "document");
    if (!validation.ok) return { ok: false, message: validation.error };
    storedDocument = await storeFile({
      file: document,
      ownerId: user.id,
      kind: "KYC_DOC",
      isPrivate: true,
    });
  }

  const submission = await db.kycSubmission.create({
    data: {
      userId: user.id,
      idType: parsed.data.idType,
      idNumberMasked: parsed.data.idNumberMasked,
      ownershipDocType: parsed.data.ownershipDocType || null,
      propertyAddress: parsed.data.propertyAddress || null,
      notes: parsed.data.notes || null,
      tamperRiskScore: "Awaiting review",
      nameMatchScore: "Awaiting review",
      pepSanctionsCheck: "Awaiting review",
      documents: storedDocument
        ? {
            create: {
              fileId: storedDocument.id,
              label: parsed.data.ownershipDocType || parsed.data.idType,
            },
          }
        : undefined,
    },
  });

  await db.user.update({ where: { id: user.id }, data: { kycStatus: "PENDING" } });

  await notifyAdmins("verify_kyc", {
    type: "KYC_SUBMITTED",
    title: "New KYC submission",
    body: `${user.name} submitted identity documents for review.`,
    href: "/admin/kyc",
  });

  await writeAudit({
    actorId: user.id,
    action: "KYC_SUBMITTED",
    module: "KYC / Verification",
    target: user.name,
    details: `KYC submission ${submission.id} created.`,
  });

  revalidatePath("/seller/verification");
  revalidatePath("/admin/kyc");
  revalidatePath("/admin");
  return { ok: true, message: "Verification submitted. Our compliance team will review it." };
}
