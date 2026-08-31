import mongoose from "mongoose";

const invoiceSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },

    businessName: { type: String, required: true },
    businessEmail: { type: String, default: "" },
    businessAddress: { type: String, default: "" },

    clientName: { type: String, required: true },
    clientEmail: { type: String, required: true },
    clientAddress: { type: String, default: "" },

    invoiceNumber: { type: String, required: true },
    invoiceDate: { type: String, required: true },
    dueDate: { type: String, required: true },

    items: [
      {
        description: { type: String, required: true },
        quantity: { type: Number, required: true, default: 1 },
        price: { type: Number, required: true },
      },
    ],

    subtotal: { type: Number, required: true, default: 0 },

    // Percentage entered by the user.
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },

    // Actual discount money amount.
    discount: { type: Number, default: 0, min: 0 },

    // Percentage entered by the user.
    taxPercent: { type: Number, default: 0, min: 0, max: 100 },

    // Actual tax money amount.
    tax: { type: Number, required: true, default: 0, min: 0 },

    total: { type: Number, required: true, default: 0, min: 0 },

    status: {
      type: String,
      enum: ["Pending", "Paid", "Overdue"],
      default: "Pending",
    },

    description: { type: String, default: "" },
    aiContent: { type: String, default: "" },
  },
  { timestamps: true }
);

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;
