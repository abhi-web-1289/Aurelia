import { z } from "zod";

export const inquiryReplySchema = z.object({
  inquiryId: z.string().min(1),
  body: z.string().trim().min(2, "Write a reply.").max(2000),
});

export const messageSchema = z.object({
  conversationId: z.string().min(1),
  body: z.string().trim().min(1, "Write a message.").max(2000),
});
