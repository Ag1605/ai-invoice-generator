
import mongoose from "mongoose";

import Invoice from "../models/Invoice.js";
import User from "../models/User.js";
import calculateInvoice from "../services/invoiceService.js";

const createError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Escape special regex characters so search input is treated literally.
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Convert MongoDB duplicate invoice-number errors into HTTP 409.
const handleDuplicateInvoiceError = (error) => {
  const isDuplicateInvoiceNumber =
    error.code === 11000 &&
    (
      error.keyPattern?.invoiceNumber ||
      error.keyValue?.invoiceNumber
    );

  if (isDuplicateInvoiceNumber) {
    throw createError(
      "An invoice with this number already exists.",
      409
    );
  }

  throw error;
};

// Calculate invoice values and convert known calculation errors to HTTP 400.
const getInvoiceCalculations = (data) => {
  try {
    return calculateInvoice(data);
  } catch (error) {
    if (error.status === 400) {
      throw error;
    }

    // Unexpected programming errors should remain server errors.
    throw error;
  }
};

// Create a new invoice.
export const createInvoice = async (req, res) => {
  const userId = req.user.id;
  const data = req.body;

  const user = await User.findById(userId);

  if (!user) {
    throw createError("User account not found.", 404);
  }

  // Use saved business details as defaults.
  const savedBusiness = user.business?.toObject
    ? user.business.toObject()
    : user.business || {};

  // Invoice-specific details override saved profile details.
  const businessDetails = {
    ...savedBusiness,
    ...(data.businessDetails || {})
  };

  if (!businessDetails.name?.trim()) {
    throw createError(
      "Please add your business name to your profile.",
      400
    );
  }

  const calculations = getInvoiceCalculations({
    ...data,
    businessDetails
  });

  let invoice;

  try {
    invoice = await Invoice.create({
      ...data,
      userId,
      businessDetails,
      ...calculations
    });
  } catch (error) {
    handleDuplicateInvoiceError(error);
  }

  return res.status(201).json({
    success: true,
    message: "Invoice created successfully.",
    invoice
  });
};

// Get invoice history with pagination and filtering.
export const getInvoices = async (req, res) => {
  const userId = req.user.id;

  const requestedPage = Number.parseInt(req.query.page, 10);
  const requestedLimit = Number.parseInt(req.query.limit, 10);

  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, 1000000)
      : 1;

  const limit =
    Number.isSafeInteger(requestedLimit) && requestedLimit > 0
      ? Math.min(requestedLimit, 50)
      : 10;

  const filter = { userId };

  if (req.query.status) {
    const allowedStatuses = ["Pending", "Paid", "Overdue"];

    if (!allowedStatuses.includes(req.query.status)) {
      throw createError("Invalid invoice status filter.", 400);
    }

    filter.status = req.query.status;
  }

  if (req.query.search) {
    const search = String(req.query.search).trim().slice(0, 100);

    if (search) {
      const safeSearch = escapeRegex(search);

      filter.$or = [
        {
          invoiceNumber: {
            $regex: safeSearch,
            $options: "i"
          }
        },
        {
          "clientDetails.name": {
            $regex: safeSearch,
            $options: "i"
          }
        }
      ];
    }
  }

  const [invoices, total] = await Promise.all([
    Invoice.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Invoice.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    invoices,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  });
};

// Get one invoice belonging to the logged-in user.
export const getInvoiceById = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw createError("Invalid invoice ID.", 400);
  }

  const invoice = await Invoice.findOne({
    _id: id,
    userId: req.user.id
  });

  if (!invoice) {
    throw createError("Invoice not found.", 404);
  }

  return res.status(200).json({
    success: true,
    invoice
  });
};

// Update an invoice and recalculate all amounts.
export const updateInvoice = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw createError("Invalid invoice ID.", 400);
  }

  const invoice = await Invoice.findOne({
    _id: id,
    userId: req.user.id
  });

  if (!invoice) {
    throw createError("Invoice not found.", 404);
  }

  const updatedData = {
    ...invoice.toObject(),
    ...req.body,
    items: req.body.items ?? invoice.items,
    businessDetails:
      req.body.businessDetails ?? invoice.businessDetails,
    clientDetails:
      req.body.clientDetails ?? invoice.clientDetails,
    invoiceDate: req.body.invoiceDate ?? invoice.invoiceDate,
    dueDate: req.body.dueDate ?? invoice.dueDate
  };

  const invoiceDate = new Date(updatedData.invoiceDate);
  const dueDate = new Date(updatedData.dueDate);

  if (
    Number.isNaN(invoiceDate.getTime()) ||
    Number.isNaN(dueDate.getTime())
  ) {
    throw createError("Invalid invoice or due date.", 400);
  }

  if (dueDate < invoiceDate) {
    throw createError(
      "Due date cannot be earlier than invoice date.",
      400
    );
  }

  const calculations = getInvoiceCalculations(updatedData);

  const allowedUpdates = [
    "invoiceNumber",
    "invoiceDate",
    "dueDate",
    "businessDetails",
    "clientDetails",
    "items",
    "currency",
    "discountType",
    "discountValue",
    "shipping",
    "amountPaid",
    "notes",
    "terms",
    "aiContent"
  ];

  for (const field of allowedUpdates) {
    if (req.body[field] !== undefined) {
      invoice[field] = req.body[field];
    }
  }

  // Never accept client-submitted totals or status.
  invoice.set(calculations);

  try {
    await invoice.save();
  } catch (error) {
    handleDuplicateInvoiceError(error);
  }

  return res.status(200).json({
    success: true,
    message: "Invoice updated successfully.",
    invoice
  });
};

// Delete an invoice belonging to the logged-in user.
export const deleteInvoice = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    throw createError("Invalid invoice ID.", 400);
  }

  const invoice = await Invoice.findOneAndDelete({
    _id: id,
    userId: req.user.id
  });

  if (!invoice) {
    throw createError("Invoice not found.", 404);
  }

  return res.status(200).json({
    success: true,
    message: "Invoice deleted successfully."
  });
};
