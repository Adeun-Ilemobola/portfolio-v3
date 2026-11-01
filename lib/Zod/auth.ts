import { z } from "zod";

export const authSessionSchema = z.object({
  id: z.string().default(() => crypto.randomUUID()),
  token: z.string(),
  expire: z.coerce.date(),
  loginCode: z.string(),
  isCodeUsed: z.boolean().default(false),
  createdAt: z.coerce.date().default(() => new Date()),
});

export type AuthSession = z.infer<typeof authSessionSchema>;
