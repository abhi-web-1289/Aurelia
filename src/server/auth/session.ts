import "server-only";
import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { db } from "@/server/db";

const SESSION_COOKIE = "aurelia_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

type SessionToken = {
  sid: string;
  uid: string;
  role: string;
  sv: number;
};

function key(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not set. Add it to .env.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(userId: string): Promise<void> {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, role: true, sessionVersion: true, status: true },
  });
  if (user.status === "SUSPENDED") {
    throw new Error("This account is suspended.");
  }

  const requestHeaders = await headers();
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000);

  await db.session.create({
    data: {
      id: sessionId,
      userId: user.id,
      sessionVersion: user.sessionVersion,
      expiresAt,
      ip: requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: requestHeaders.get("user-agent")?.slice(0, 300) ?? null,
    },
  });

  const token = await new SignJWT({
    sid: sessionId,
    uid: user.id,
    role: user.role,
    sv: user.sessionVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(key());

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function readSessionToken(): Promise<SessionToken | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, key());
    if (
      typeof payload.sid !== "string" ||
      typeof payload.uid !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.sv !== "number"
    ) {
      return null;
    }
    return {
      sid: payload.sid,
      uid: payload.uid,
      role: payload.role,
      sv: payload.sv,
    };
  } catch {
    return null;
  }
}

export async function destroySession(): Promise<void> {
  const token = await readSessionToken();
  if (token) {
    await db.session.deleteMany({ where: { id: token.sid } });
  }
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function revokeAllSessions(userId: string): Promise<void> {
  await db.$transaction([
    db.user.update({
      where: { id: userId },
      data: { sessionVersion: { increment: 1 } },
    }),
    db.session.deleteMany({ where: { userId } }),
  ]);
}


export async function loadSessionUser(token: SessionToken) {
  const session = await db.session.findUnique({
    where: { id: token.sid },
    include: {
      user: {
        include: {
          profile: true,
        },
      },
    },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) return null;
  if (session.userId !== token.uid) return null;
  if (session.sessionVersion !== session.user.sessionVersion) return null;
  if (session.user.status !== "ACTIVE") return null;

  return session.user;
}

export type { SessionToken };
