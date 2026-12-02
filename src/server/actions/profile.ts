"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireRole, requireUser } from "@/server/auth/dal";
import { changePasswordSchema } from "@/lib/validators/auth";
import { payoutSchema, profileSchema } from "@/lib/validators/profile";
import { toFieldErrors } from "@/lib/validation";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession } from "@/server/auth/session";
import type { ActionState } from "@/lib/types";

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    location: formData.get("location"),
    bio: formData.get("bio"),
    roleTitle: formData.get("roleTitle"),
    budgetRange: formData.get("budgetRange"),
    preferredTypes: formData.get("preferredTypes"),
    avatarUrl: formData.get("avatarUrl"),
    notifyInApp: formData.get("notifyInApp"),
    notifyEmail: formData.get("notifyEmail"),
    notifySms: formData.get("notifySms"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const preferredTypes = (parsed.data.preferredTypes ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { name: parsed.data.name } }),
    db.profile.upsert({
      where: { userId: user.id },
      update: {
        phone: parsed.data.phone || null,
        location: parsed.data.location || null,
        bio: parsed.data.bio || null,
        roleTitle: parsed.data.roleTitle || null,
        budgetRange: parsed.data.budgetRange || null,
        preferredTypes,
        avatarUrl: parsed.data.avatarUrl || null,
        notifyInApp: parsed.data.notifyInApp,
        notifyEmail: parsed.data.notifyEmail,
        notifySms: parsed.data.notifySms,
      },
      create: {
        userId: user.id,
        phone: parsed.data.phone || null,
        location: parsed.data.location || null,
        bio: parsed.data.bio || null,
        roleTitle: parsed.data.roleTitle || null,
        budgetRange: parsed.data.budgetRange || null,
        preferredTypes,
        avatarUrl: parsed.data.avatarUrl || null,
        notifyInApp: parsed.data.notifyInApp,
        notifyEmail: parsed.data.notifyEmail,
        notifySms: parsed.data.notifySms,
      },
    }),
  ]);

  revalidatePath("/buyer/profile");
  revalidatePath("/seller/profile");
  revalidatePath("/buyer");
  revalidatePath("/seller");
  return { ok: true, message: "Profile updated." };
}

export async function updatePayoutAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("SELLER");
  const parsed = payoutSchema.safeParse({
    bankName: formData.get("bankName"),
    accountName: formData.get("accountName"),
    accountLast4: formData.get("accountLast4"),
    bkashNumber: formData.get("bkashNumber"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the payout details.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const existing = await db.profile.findUnique({ where: { userId: user.id } });
  const current =
    existing?.payoutDetails && typeof existing.payoutDetails === "object"
      ? (existing.payoutDetails as Record<string, unknown>)
      : {};

  const payoutDetails = {
    ...current,
    bankName: parsed.data.bankName || null,
    accountName: parsed.data.accountName || null,
    accountLast4: parsed.data.accountLast4 || null,
    bkashNumber: parsed.data.bkashNumber || null,
    updatedAt: new Date().toISOString(),
  };

  await db.profile.upsert({
    where: { userId: user.id },
    update: { payoutDetails },
    create: { userId: user.id, payoutDetails },
  });

  revalidatePath("/seller/profile");
  return { ok: true, message: "Payout details saved." };
}

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Check the form.", fieldErrors: toFieldErrors(parsed.error) };
  }

  const record = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { passwordHash: true },
  });

  const valid = await verifyPassword(parsed.data.currentPassword, record.passwordHash);
  if (!valid) {
    return {
      ok: false,
      fieldErrors: { currentPassword: ["Your current password is incorrect."] },
    };
  }

  await db.$transaction([
    db.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(parsed.data.password),
        sessionVersion: { increment: 1 },
      },
    }),
    db.session.deleteMany({ where: { userId: user.id } }),
  ]);

  await createSession(user.id);

  return { ok: true, message: "Password changed." };
}
