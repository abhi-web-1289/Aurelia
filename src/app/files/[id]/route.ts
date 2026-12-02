import { db } from "@/server/db";
import { getCurrentUser } from "@/server/auth/dal";
import { can } from "@/server/auth/permissions";

export const dynamic = "force-dynamic";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function errorResponse(status: number, message: string) {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const file = await db.storedFile.findUnique({
    where: { id },
    select: {
      id: true,
      ownerId: true,
      kind: true,
      mimeType: true,
      sizeBytes: true,
      data: true,
      isPrivate: true,
      listingImages: {
        select: { listing: { select: { moderationStatus: true } } },
      },
      listingDocuments: {
        select: { listing: { select: { sellerId: true } } },
      },
      offerDocuments: {
        select: {
          offer: { select: { buyerId: true, listing: { select: { sellerId: true } } } },
        },
      },
    },
  });

  if (!file) return errorResponse(404, "File not found.");

  const user = await getCurrentUser();
  const isOwner = user?.id === file.ownerId;
  const isAdmin = user?.role === "ADMIN";

  let allowed = false;
  let publicCache = false;

  if (isOwner || isAdmin) {
    allowed = true;
  } else if (file.kind === "LISTING_IMAGE") {
    const approved = file.listingImages.some(
      (image) => image.listing.moderationStatus === "APPROVED",
    );
    allowed = !file.isPrivate && approved;
    publicCache = allowed;
  } else if (file.kind === "AVATAR") {
    allowed = !file.isPrivate;
    publicCache = allowed;
  } else if (file.kind === "OFFER_DOC") {
    allowed = Boolean(
      user &&
        file.offerDocuments.some(
          (document) =>
            document.offer.buyerId === user.id ||
            document.offer.listing.sellerId === user.id,
        ),
    );
  } else if (file.kind === "DEED") {
    allowed = Boolean(
      user &&
        (file.listingDocuments.some(
          (document) => document.listing.sellerId === user.id,
        ) ||
          (user.role === "ADMIN" && can(user.adminRole, "view_kyc_docs"))),
    );
  }

  if (!allowed) return errorResponse(403, "You do not have access to this file.");

  if (isAdmin && !isOwner && (file.kind === "KYC_DOC" || file.kind === "DEED")) {
    if (!can(user?.adminRole, "view_kyc_docs")) {
      return errorResponse(403, "You do not have access to this file.");
    }
  }

  const extension = EXTENSIONS[file.mimeType] ?? "bin";
  const filename = `${file.kind.toLowerCase().replaceAll("_", "-")}-${file.id}.${extension}`;

  const headers = new Headers({
    "Content-Type": file.mimeType,
    "Content-Length": String(file.sizeBytes),
    "Content-Disposition": `inline; filename="${filename}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": publicCache
      ? "public, max-age=31536000, immutable"
      : "private, no-store",
  });

  if (!publicCache) {
    headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
  }

  return new Response(file.data, { headers });
}
