
import mongoose from "mongoose";

// ========================================
// BUSINESS DETAILS SNAPSHOT
// ========================================

const businessDetailsSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: ""
    },

    phone: {
      type: String,
      trim: true,
      default: ""
    },

    address: {
      type: String,
      trim: true,
      default: ""
    },

    taxId: {
      type: String,
      trim: true,
      default: ""
    },

    logoUrl: {
      type: String,
      default: ""
    }
  },
  { _id: false }
);

// ========================================
// CLIENT DETAILS
// ========================================

const clientDetailsSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: ""
    },

    phone: {
      type: String,
      trim: true,
      default: ""
    },

    address: {
      type: String,
      trim: true,
      default: ""
    }
  },
  { _id: false }
);

// ========================================
// INDIVIDUAL INVOICE ITEM
// ========================================

const invoiceItemSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.001
    },

    // Price per unit in the selected currency.
    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },

    // Individual item tax percentage.
    taxPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },

    // Calculated by the invoice calculation service.
    lineSubtotal: {
      type: Number,
      default: 0,
      min: 0
    },

    lineTax: {
      type: Number,
      default: 0,
      min: 0
    },

    lineTotal: {
      type: Number,
      default: 0,
      min: 0
    }
  }
);

// ========================================
// INVOICE SCHEMA
// ========================================

const invoiceSchema = new mongoose.Schema(
  {
    // Invoice owner.
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // Invoice identification.
    invoiceNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50
    },

    invoiceDate: {
      type: Date,
      required: true
    },

    dueDate: {
      type: Date,
      required: true
    },

    // Seller and client information.
    businessDetails: {
      type: businessDetailsSchema,
      required: true
    },

    clientDetails: {
      type: clientDetailsSchema,
      required: true
    },

    // Multiple invoice items.
    items: {
      type: [invoiceItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "An invoice must contain at least one item"
      }
    },

    // Currency.
    currency: {
      type: String,
      default: "INR",
      uppercase: true,
      trim: true,
      match: /^[A-Z]{3}$/
    },

    // Invoice calculations.
    subtotal: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },

    // Discount configuration.
    discountType: {
      type: String,
      enum: ["percentage", "fixed"],
      default: "percentage"
    },

    discountValue: {
      type: Number,
      default: 0,
      min: 0
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0
    },

    // Total tax.
    tax: {
      type: Number,
      default: 0,
      min: 0
    },

    // Additional shipping charges.
    shipping: {
      type: Number,
      default: 0,
      min: 0
    },

    // Final invoice amount.
    total: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },

    // Payment tracking.
    amountPaid: {
      type: Number,
      default: 0,
      min: 0
    },

    balanceDue: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },

    status: {
      type: String,
      enum: ["Pending", "Paid", "Overdue"],
      default: "Pending"
    },

    // Additional information.
    notes: {
      type: String,
      default: "",
      maxlength: 3000
    },

    terms: {
      type: String,
      default: "",
      maxlength: 3000
    },

    // Preserve AI-generated content.
    aiContent: {
      type: String,
      default: ""
    }
  },

  {
    timestamps: true,
    versionKey: false
  }
);

// ========================================
// DATABASE INDEXES
// ========================================

// Efficient invoice history.
invoiceSchema.index({
  userId: 1,
  createdAt: -1
});

// Unique invoice number per user.
invoiceSchema.index(
  {
    userId: 1,
    invoiceNumber: 1
  },
  {
    unique: true
  }
);

// Efficient status filtering.
invoiceSchema.index({
  userId: 1,
  status: 1
});

// ========================================
// EXPORT MODEL
// ========================================

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;
