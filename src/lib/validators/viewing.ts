import { z } from "zod";

export const viewingSchema = z.object({
  listingId: z.string().min(1, "Choose a property."),
  date: z
    .string()
    .min(1, "Choose a date.")
    .refine((value) => {
      const date = new Date(`${value}T00:00:00`);
      return !Number.isNaN(date.getTime()) && date.getTime() >= new Date().setHours(0, 0, 0, 0);
    }, "Choose a date in the future."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Choose a time."),
  type: z.enum(["IN_PERSON", "VIRTUAL"]),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const viewingDecisionSchema = z.object({
  viewingId: z.string().min(1),
  action: z.enum(["confirm", "decline", "complete", "cancel"]),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});
