
import { z } from "zod";

const businessDetailsSchema = z.object({
  name: z.string().trim().min(1).max(150),
  email: z.string().trim().email().or(z.literal("")).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(1000).optional(),
  taxId: z.string().trim().max(100).optional(),
  logoUrl: z.string().trim().max(2048).optional()
});

const clientDetailsSchema = z.object({
  name: z.string().trim().min(1).max(150),
  email: z.string().trim().email().or(z.literal("")).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(1000).optional()
});

const invoiceItemSchema = z.object({
  description: z.string().trim().min(1).max(500),

  quantity: z.number().finite().positive().max(1000000),

  unitPrice: z.number().finite().nonnegative().max(1000000000),

  taxPercent: z.number().finite().min(0).max(100).default(0)
});

const invoiceBaseSchema = z.object({
  invoiceNumber: z.string().trim().min(1).max(50),

  invoiceDate: z.coerce.date(),

  dueDate: z.coerce.date(),

  businessDetails: businessDetailsSchema.optional(),

  clientDetails: clientDetailsSchema,

  items: z.array(invoiceItemSchema).min(1).max(100),

  currency: z.string().trim().toUpperCase()
    .regex(/^[A-Z]{3}$/)
    .default("INR"),

  discountType: z.enum(["percentage", "fixed"])
    .default("percentage"),

  discountValue: z.number().finite().nonnegative().max(1000000000)
    .default(0),

  shipping: z.number().finite().nonnegative().max(1000000000)
    .default(0),

  amountPaid: z.number().finite().nonnegative().max(1000000000)
    .default(0),

  notes: z.string().max(3000).optional().default(""),

  terms: z.string().max(3000).optional().default(""),

  aiContent: z.string().max(10000).optional().default("")
}).strict();

export const createInvoiceSchema = invoiceBaseSchema.refine(
  (data) => data.dueDate >= data.invoiceDate,
  {
    message: "Due date cannot be earlier than invoice date.",
    path: ["dueDate"]
  }
);

export const updateInvoiceSchema = invoiceBaseSchema.partial()
  .strict()
  .refine(
    (data) => {
      if (data.invoiceDate && data.dueDate) {
        return data.dueDate >= data.invoiceDate;
      }

      return true;
    },
    {
      message: "Due date cannot be earlier than invoice date.",
      path: ["dueDate"]
    }
  );
