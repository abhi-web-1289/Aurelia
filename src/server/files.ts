import "server-only";
import { createHash } from "node:crypto";
import type { FileKind } from "@prisma/client";
import { db } from "@/server/db";

const MAX_FILE_BYTES = 2 * 1024 * 1024;

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const DOCUMENT_TYPES = new Set(["application/pdf", ...IMAGE_TYPES]);

export type FileValidation = { ok: true } | { ok: false; error: string };

export function validateFile(file: File, allowed: "image" | "document"): FileValidation {
  if (file.size === 0) return { ok: false, error: "The file is empty." };
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, error: "Files must be 2 MB or smaller." };
  }
  const types = allowed === "image" ? IMAGE_TYPES : DOCUMENT_TYPES;
  if (!types.has(file.type)) {
    return {
      ok: false,
      error:
        allowed === "image"
          ? "Upload a JPG, PNG or WebP image."
          : "Upload a PDF, JPG, PNG or WebP file.",
    };
  }
  return { ok: true };
}

type StoreFileInput = {
  file: File;
  ownerId: string;
  kind: FileKind;
  isPrivate: boolean;
};

export async function storeFile({ file, ownerId, kind, isPrivate }: StoreFileInput) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const sha256 = createHash("sha256").update(buffer).digest("hex");

  return db.storedFile.create({
    data: {
      ownerId,
      kind,
      mimeType: file.type,
      sizeBytes: buffer.byteLength,
      sha256,
      data: buffer,
      isPrivate,
    },
    select: { id: true, mimeType: true, sizeBytes: true },
  });
}

