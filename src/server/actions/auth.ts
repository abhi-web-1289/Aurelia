"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession, destroySession } from "@/server/auth/session";
import { roleHome } from "@/server/auth/dal";
import {
  checkRateLimit,
  clearFailures,
  recordFailure,
} from "@/server/auth/rate-limit";
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validators/auth";
import { isSafePath, toFieldErrors } from "@/lib/validation";
import { notifyUser } from "@/server/notify";
import type { ActionState } from "@/lib/types";

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const requestHeaders = await headers();
  const ip =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const rateKey = `${parsed.data.email}:${ip}`;
  const limit = checkRateLimit(rateKey);

  if (!limit.allowed) {
    return {
      ok: false,
      message: `Too many attempts. Try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minutes.`,
    };
  }

  const user = await db.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, role: true, passwordHash: true, status: true },
  });

  const valid = user
    ? await verifyPassword(parsed.data.password, user.passwordHash)
    : false;

  if (!user || !valid || user.status !== "ACTIVE") {
    recordFailure(rateKey);
    return { ok: false, message: "Invalid email or password." };
  }

  clearFailures(rateKey);
  await createSession(user.id);

  const returnUrl = formData.get("returnUrl");
  const requestedPath = typeof returnUrl === "string" ? returnUrl : null;
  const destination = isSafePath(requestedPath)
    ? requestedPath
    : roleHome(user.role);
  redirect(destination);
}

export async function registerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    role: formData.get("role"),
    phone: formData.get("phone"),
    location: formData.get("location"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const existing = await db.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (existing) {
    return {
      ok: false,
      fieldErrors: { email: ["An account with this email already exists."] },
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await db.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: parsed.data.role,
      profile: {
        create: {
          phone: parsed.data.phone || null,
          location: parsed.data.location || null,
          roleTitle:
            parsed.data.role === "SELLER"
              ? "Seller / Landowner"
              : "Buyer / Renter",
        },
      },
    },
  });

  await notifyUser(user.id, {
    type: "WELCOME",
    title: "Welcome to EstateX",
    body:
      parsed.data.role === "SELLER"
        ? "Complete KYC verification to start publishing listings."
        : "Browse approved residences and save your favourites.",
    href:
      parsed.data.role === "SELLER" ? "/seller/verification" : "/properties",
  });

  await createSession(user.id);
  redirect(roleHome(user.role));
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}

export async function quickLoginAction(formData: FormData): Promise<void> {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.ENABLE_DEV_QUICK_LOGIN !== "true"
  ) {
    throw new Error("Quick login is disabled.");
  }
  const email = formData.get("email");
  if (typeof email !== "string") throw new Error("Missing demo account.");

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, role: true, status: true },
  });
  if (!user || user.status !== "ACTIVE")
    throw new Error("Demo account is unavailable.");

  await createSession(user.id);
  redirect(roleHome(user.role));
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the form.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const tokenHash = createHash("sha256")
    .update(parsed.data.token)
    .digest("hex");
  const record = await db.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: { select: { id: true } } },
  });

  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    return { ok: false, message: "This reset link is invalid or has expired." };
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await db.$transaction([
    db.user.update({
      where: { id: record.userId },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    }),
    db.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    db.session.deleteMany({ where: { userId: record.userId } }),
  ]);

  redirect("/login?reset=1");
}
