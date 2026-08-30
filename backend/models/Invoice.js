import mongoose from "mongoose";

const invoiceSchema = new mongoose.Schema(
  {
    // ==========================================
    // CLERK USER ID
    // ==========================================

    // This connects the invoice to the
    // currently logged-in Clerk user.
    userId: {
      type: String,
      required: true,
      index: true,
    },


    // ==========================================
    // BUSINESS DETAILS
    // ==========================================

    businessName: {
      type: String,
      required: true,
    },

    businessEmail: {
      type: String,
      default: "",
    },

    businessAddress: {
      type: String,
      default: "",
    },


    // ==========================================
    // CLIENT DETAILS
    // ==========================================

    clientName: {
      type: String,
      required: true,
    },

    clientEmail: {
      type: String,
      required: true,
    },

    clientAddress: {
      type: String,
      default: "",
    },


    // ==========================================
    // INVOICE DETAILS
    // ==========================================

    invoiceNumber: {
      type: String,
      required: true,
    },

    invoiceDate: {
      type: String,
      required: true,
    },

    dueDate: {
      type: String,
      required: true,
    },


    // ==========================================
    // INVOICE ITEMS
    // ==========================================

    items: [
      {
        description: {
          type: String,
          required: true,
        },

        quantity: {
          type: Number,
          required: true,
          default: 1,
        },

        price: {
          type: Number,
          required: true,
        },
      },
    ],


    // ==========================================
    // TOTALS
    // ==========================================

    subtotal: {
      type: Number,
      required: true,
      default: 0,
    },

    tax: {
      type: Number,
      required: true,
      default: 0,
    },

    total: {
      type: Number,
      required: true,
      default: 0,
    },
// ==========================================
// INVOICE STATUS
// ==========================================

status: {
  type: String,
  enum: ["Pending", "Paid", "Overdue"],
  default: "Pending",
},

    // ==========================================
    // OLD DESCRIPTION
    // ==========================================

    description: {
      type: String,
      default: "",
    },


    // ==========================================
    // AI CONTENT
    // ==========================================

    aiContent: {
      type: String,
      default: "",
    },
  },

  {
    timestamps: true,
  }
);

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;