
import { z } from "zod";

// Validate business profile fields.
// Empty strings are allowed because users may not have every detail.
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

const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => value === "" || z.url().safeParse(value).success,
    "Enter a valid logo URL."
  )
  .optional();

export const updateBusinessProfileSchema = z
  .object({
    name: optionalText(150),
    email: optionalEmail,
    phone: optionalText(30),
    address: optionalText(500),
    taxId: optionalText(50),
    logoUrl: optionalUrl
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one business profile field to update."
  );
