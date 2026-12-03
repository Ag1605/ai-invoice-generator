import mongoose from "mongoose";
import Invoice from "../models/Invoice.js";
import User from "../models/User.js";
import calculateInvoice from "../services/invoiceService.js";
import generateInvoiceContent, { generateInvoiceDraft } from "../services/geminiService.js";
import { createInvoiceSchema } from "../validators/invoiceValidators.js";

const createError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Generate a new invoice from natural language, then save it for this user.
export const createInvoiceFromAI = async (req, res) => {
  const description = typeof req.body?.description === "string"
    ? req.body.description.trim()
    : "";

  if (description.length < 20 || description.length > 5000) {
    throw createError("Please provide invoice details between 20 and 5000 characters.", 400);
  }

  const user = await User.findById(req.user.id);
  if (!user) throw createError("User account not found.", 404);

  const savedBusiness = user.business?.toObject
    ? user.business.toObject()
    : (user.business || {});

  if (!savedBusiness.name?.trim()) {
    throw createError("Please save your business name in My Profile before generating an AI invoice.", 400);
  }

  const raw = await generateInvoiceDraft(description, savedBusiness);
  let parsed;
  try {
    parsed = JSON.parse(raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
  } catch {
    throw createError("AI returned an unreadable invoice. Please try a more specific description.", 502);
  }

  const today = new Date();
  const invoiceDate = parsed.invoiceDate || today.toISOString().slice(0, 10);
  const defaultDueDate = new Date(today);
  defaultDueDate.setDate(defaultDueDate.getDate() + 14);

  const invoiceData = {
    invoiceNumber: `INV-${Date.now()}`,
    invoiceDate,
    dueDate: parsed.dueDate || defaultDueDate.toISOString().slice(0, 10),
    businessDetails: {
      name: savedBusiness.name,
      email: savedBusiness.email || user.email || "",
      phone: savedBusiness.phone || "",
      address: savedBusiness.address || "",
      taxId: savedBusiness.taxId || "",
      logoUrl: savedBusiness.logoUrl || ""
    },
    clientDetails: parsed.clientDetails || {},
    items: parsed.items || [],
    currency: parsed.currency || "INR",
    discountType: parsed.discountType || "percentage",
    discountValue: Number(parsed.discountValue || 0),
    shipping: Number(parsed.shipping || 0),
    amountPaid: 0,
    notes: typeof parsed.notes === "string" ? parsed.notes : "",
    terms: typeof parsed.terms === "string" ? parsed.terms : ""
  };

  const validated = createInvoiceSchema.safeParse(invoiceData);
  if (!validated.success) {
    const details = validated.error.issues.map((issue) => issue.message).join(" ");
    throw createError(`AI could not extract a complete invoice: ${details}`, 422);
  }

  const calculations = calculateInvoice(validated.data);
  const invoice = await Invoice.create({
    ...validated.data,
    userId: user._id,
    ...calculations
  });

  return res.status(201).json({
    success: true,
    message: "AI invoice created successfully.",
    invoice
  });
};

// Generate professional AI content for an already-created invoice.
export const generateInvoiceAI = async (req, res) => {
  const { invoiceId } = req.params;

  if (!mongoose.isValidObjectId(invoiceId)) {
    throw createError("Invalid invoice ID.", 400);
  }

  const invoice = await Invoice.findOne({ _id: invoiceId, userId: req.user.id });
  if (!invoice) throw createError("Invoice not found.", 404);

  const aiContent = await generateInvoiceContent(invoice.toObject());
  invoice.aiContent = aiContent;
  await invoice.save();

  return res.status(200).json({
    success: true,
    message: "AI invoice content generated successfully.",
    aiContent,
    invoice
  });
};
