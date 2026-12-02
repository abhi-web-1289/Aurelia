"use server";

import { db } from "@/server/db";
import { newsletterSchema, valuationSchema } from "@/lib/validators/public";
import { toFieldErrors } from "@/lib/validation";
import { notifyAdmins } from "@/server/notify";
import type { ActionState } from "@/lib/types";

export async function submitValuationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = valuationSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    propertyType: formData.get("propertyType"),
    location: formData.get("location"),
    estimatedValue: formData.get("estimatedValue"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  await db.valuationRequest.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      propertyType: parsed.data.propertyType,
      location: parsed.data.location,
      estimatedValue: parsed.data.estimatedValue,
      notes: parsed.data.notes || null,
    },
  });

  await notifyAdmins("manage_cms", {
    type: "VALUATION_REQUEST",
    title: "New valuation request",
    body: `${parsed.data.name} requested a valuation for ${parsed.data.location}.`,
    href: "/admin/analytics",
  });

  return { ok: true, message: "Thank you. An advisor will contact you within one business day." };
}

export async function subscribeNewsletterAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = newsletterSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { ok: false, message: "Enter a valid email address." };
  }

  await db.newsletterSubscriber.upsert({
    where: { email: parsed.data.email },
    update: {},
    create: { email: parsed.data.email },
  });

  return { ok: true, message: "You are on the list. Watch your inbox for new residences." };
}
