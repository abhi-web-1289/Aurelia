import { z } from "zod";
import { checkboxBoolean } from "@/lib/validation";

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  location: z.string().trim().max(120).optional().or(z.literal("")),
  bio: z.string().trim().max(1000).optional().or(z.literal("")),
  roleTitle: z.string().trim().max(120).optional().or(z.literal("")),
  budgetRange: z.string().trim().max(120).optional().or(z.literal("")),
  preferredTypes: z.string().max(300).optional().or(z.literal("")),
  avatarUrl: z
    .union([z.string().trim().url("Enter a valid image URL."), z.literal("")])
    .optional(),
  notifyInApp: checkboxBoolean,
  notifyEmail: checkboxBoolean,
  notifySms: checkboxBoolean,
});

export const payoutSchema = z.object({
  bankName: z.string().trim().max(120).optional().or(z.literal("")),
  accountName: z.string().trim().max(120).optional().or(z.literal("")),
  accountLast4: z
    .string()
    .trim()
    .regex(/^\d{0,4}$/, "Use only the last four digits.")
    .optional()
    .or(z.literal("")),
  bkashNumber: z.string().trim().max(40).optional().or(z.literal("")),
});

export const verificationSchema = z.object({
  idType: z.string().trim().min(2, "Choose an ID type.").max(120),
  idNumberMasked: z.string().trim().min(4, "Enter the masked ID number.").max(40),
  ownershipDocType: z.string().trim().max(120).optional().or(z.literal("")),
  propertyAddress: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});
