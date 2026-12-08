import { z } from "zod";

export const ContactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120, "Name is too long").default(""),
  email: z.string().trim().email("Invalid email address").max(254, "Email is too long").default(""),
  message: z.string().trim().min(1, "Message is required").max(5000, "Message is too long").default(""),
  company: z.string().trim().max(120, "Company name is too long").optional().default(""),
  website: z.string().max(200).optional(),
});

export type ContactData = z.infer<typeof ContactSchema>;
