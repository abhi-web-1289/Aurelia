import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "aurelia_session";

const ROLE_HOME: Record<string, string> = {
  BUYER: "/buyer",
  SELLER: "/seller",
  ADMIN: "/admin",
};

type SessionToken = {
  uid: string;
  role: string;
};

async function readSessionToken(token: string | undefined): Promise<SessionToken | null> {
  if (!token) return null;

  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
    });
    if (typeof payload.uid !== "string" || typeof payload.role !== "string") {
      return null;
    }
    return { uid: payload.uid, role: payload.role };
  } catch {
    return null;
  }
}

function requiredRole(pathname: string): "BUYER" | "SELLER" | "ADMIN" | null {
  if (pathname === "/buyer" || pathname.startsWith("/buyer/")) return "BUYER";
  if (pathname === "/seller" || pathname.startsWith("/seller/")) return "SELLER";
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "ADMIN";
  return null;
}

function isAuthPath(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/reset-password" ||
    pathname.startsWith("/reset-password/")
  );
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = await readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (isAuthPath(pathname)) {
    if (token) {
      return NextResponse.redirect(new URL(ROLE_HOME[token.role] ?? "/", request.url));
    }
    return NextResponse.next();
  }

  const role = requiredRole(pathname);
  if (!role) return NextResponse.next();

  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("returnUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (token.role !== role) {
    return NextResponse.redirect(new URL(ROLE_HOME[token.role] ?? "/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/reset-password/:path*",
    "/buyer/:path*",
    "/seller/:path*",
    "/admin/:path*",
  ],
};
