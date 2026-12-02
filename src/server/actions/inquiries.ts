"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole } from "@/server/auth/dal";
import { inquiryReplySchema } from "@/lib/validators/inquiry";
import { toFieldErrors } from "@/lib/validation";
import { notifyUser } from "@/server/notify";
import type { ActionState } from "@/lib/types";

export async function replyInquiryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const parsed = inquiryReplySchema.safeParse({
    inquiryId: formData.get("inquiryId"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the reply.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const inquiry = await db.inquiry.findFirst({
    where: { id: parsed.data.inquiryId, listing: { sellerId: user.id } },
    include: {
      listing: { select: { title: true } },
      buyer: { select: { id: true } },
    },
  });
  if (!inquiry) return { ok: false, message: "Inquiry not found." };

  await db.$transaction([
    db.inquiryReply.create({
      data: { inquiryId: inquiry.id, authorId: user.id, body: parsed.data.body },
    }),
    db.inquiry.update({ where: { id: inquiry.id }, data: { status: "REPLIED" } }),
  ]);

  await notifyUser(inquiry.buyer.id, {
    type: "INQUIRY_REPLIED",
    title: "Seller replied to your inquiry",
    body: `${user.name} replied about ${inquiry.listing.title}.`,
    href: "/properties",
  });

  revalidatePath("/seller/inquiries");
  revalidatePath("/seller");
  return { ok: true, message: "Reply sent." };
}
