import { z } from "zod";

export const offerSchema = z.object({
  listingId: z.string().min(1, "Choose a property."),
  kind: z.enum(["PURCHASE", "LEASE"]),
  amount: z.coerce.number().positive("Enter a valid offer amount."),
  deposit: z
    .union([z.coerce.number().min(0), z.literal("")])
    .optional()
    .transform((value) => (value === "" || value === undefined ? null : value)),
  contingencyDays: z
    .union([z.coerce.number().int().min(0).max(365), z.literal("")])
    .optional()
    .transform((value) => (value === "" || value === undefined ? null : value)),
  closingTimeline: z.string().trim().max(160).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const offerDecisionSchema = z.object({
  offerId: z.string().min(1),
  action: z.enum(["accept", "reject", "counter"]),
  counterAmount: z
    .union([z.coerce.number().positive(), z.literal("")])
    .optional()
    .transform((value) => (value === "" || value === undefined ? null : value)),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});
