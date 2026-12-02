import { z } from "zod";

export const valuationSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  propertyType: z.string().trim().min(2, "Choose a property type.").max(60),
  location: z.string().trim().min(2, "Enter the location.").max(160),
  estimatedValue: z
    .union([z.coerce.number().positive(), z.literal("")])
    .optional()
    .transform((value) => (value === "" || value === undefined ? null : value)),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
});
