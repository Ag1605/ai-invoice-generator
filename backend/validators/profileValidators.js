import { z } from "zod";

const optionalText = (maxLength) =>
  z.string().trim().max(maxLength).optional();

const optionalEmail = z
  .string()
  .trim()
  .max(254)
  .refine(
    (value) => value === "" || z.email().safeParse(value).success,
    "Enter a valid business email."
  )
  .optional();

export const updateBusinessProfileSchema = z.object({
  business: z.object({
    name: optionalText(150),
    email: optionalEmail,
    phone: optionalText(30),
    address: optionalText(500),
    taxId: optionalText(50),
    logoUrl: z.string().trim().max(2048).optional()
  }).strict().refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one business profile field to update."
  )
}).strict();
