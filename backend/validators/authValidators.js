
import { Buffer } from "node:buffer";
import { z } from "zod";

// bcrypt supports a maximum of 72 UTF-8 bytes.
const passwordSchema = z.string()
  .min(12, "Password must contain at least 12 characters")
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 bytes"
  );

export const registerSchema = z.object({
  name: z.string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100),

  email: z.string()
    .trim()
    .email("Enter a valid email address")
    .max(254)
    .transform((value) => value.toLowerCase()),

  password: passwordSchema
}).strict();

export const loginSchema = z.object({
  email: z.string()
    .trim()
    .email("Enter a valid email address")
    .transform((value) => value.toLowerCase()),

  password: z.string()
    .min(1, "Password is required")
    .refine(
      (password) => Buffer.byteLength(password, "utf8") <= 72,
      "Password must not exceed 72 bytes"
    )
}).strict();

export const forgotPasswordSchema = z.object({
  email: z.string()
    .trim()
    .email("Enter a valid email address")
    .max(254)
    .transform((value) => value.toLowerCase())
}).strict();

export const resetPasswordSchema = z.object({
  token: z.string().length(64),
  password: passwordSchema
}).strict();

export const googleLoginSchema = z.object({
  credential: z.string()
    .min(100)
    .max(10000)
}).strict();
