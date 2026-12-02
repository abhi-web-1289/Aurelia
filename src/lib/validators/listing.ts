import { z } from "zod";
import { checkboxBoolean } from "@/lib/validation";

const optionalInt = (min: number, max: number) =>
  z
    .union([z.coerce.number().int().min(min).max(max), z.literal(""), z.null()])
    .optional()
    .transform((value) => (value === "" || value === null || value === undefined ? null : value));

export const listingSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(6, "Give the listing a descriptive title.").max(160),
  description: z.string().trim().min(40, "Write at least 40 characters.").max(4000),
  purpose: z.enum(["SALE", "RENT", "NEW"]),
  type: z.string().trim().min(2, "Choose a property type.").max(60),
  price: z.coerce.number().positive("Enter a positive price."),
  neighborhoodId: z.string().optional().or(z.literal("")),
  beds: optionalInt(0, 50),
  baths: optionalInt(0, 50),
  areaSqFt: optionalInt(1, 1_000_000),
  lotSize: z.string().trim().max(80).optional().or(z.literal("")),
  estYear: optionalInt(1800, 2100),
  hoa: z
    .union([z.coerce.number().min(0), z.literal(""), z.null()])
    .optional()
    .transform((value) => (value === "" || value === null || value === undefined ? null : value)),
  view: z.string().trim().max(160).optional().or(z.literal("")),
  pool: checkboxBoolean,
  amenities: z.string().max(2000).optional().or(z.literal("")),
  imageUrls: z.string().max(8000).optional().or(z.literal("")),
  submitForReview: checkboxBoolean,
});
