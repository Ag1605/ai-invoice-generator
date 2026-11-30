
class InvoiceCalculationError extends Error {
  constructor(message) {
    super(message);
    this.name = "InvoiceCalculationError";
    this.status = 400;
  }
}

// Round money values to two decimal places.
const roundMoney = (amount) => {
  if (!Number.isFinite(amount)) {
    throw new InvoiceCalculationError(
      "Invoice calculation produced an invalid amount."
    );
  }

  return Math.round((amount + Number.EPSILON) * 100) / 100;
};

// Validate a numeric amount.
const validateAmount = (value, fieldName) => {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    throw new InvoiceCalculationError(
      `${fieldName} must be a valid non-negative number.`
    );
  }

  return amount;
};

// Calculate invoice totals securely on the backend.
const calculateInvoice = (data) => {
  const {
    items,
    discountType = "percentage",
    discountValue = 0,
    shipping = 0,
    amountPaid = 0,
    dueDate
  } = data;

  // Validate invoice items.
  if (!Array.isArray(items) || items.length === 0) {
    throw new InvoiceCalculationError(
      "An invoice must contain at least one item."
    );
  }

  if (items.length > 100) {
    throw new InvoiceCalculationError(
      "An invoice cannot contain more than 100 items."
    );
  }

  // Validate due date when supplied.
  if (dueDate !== undefined && dueDate !== null && dueDate !== "") {
    const parsedDueDate = new Date(dueDate);

    if (Number.isNaN(parsedDueDate.getTime())) {
      throw new InvoiceCalculationError(
        "Please provide a valid invoice due date."
      );
    }
  }

  // Calculate each invoice line independently.
  const calculatedItems = items.map((item) => {
    const description = String(item.description || "").trim();

    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);
    const taxPercent = Number(item.taxPercent ?? 0);

    if (!description) {
      throw new InvoiceCalculationError(
        "Every invoice item must have a description."
      );
    }

    if (
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(unitPrice) ||
      unitPrice < 0 ||
      !Number.isFinite(taxPercent) ||
      taxPercent < 0 ||
      taxPercent > 100
    ) {
      throw new InvoiceCalculationError(
        "One or more invoice items contain invalid values."
      );
    }

    // Calculate line subtotal.
    const lineSubtotal = roundMoney(
      quantity * unitPrice
    );

    // Calculate tax for this line.
    const lineTax = roundMoney(
      (lineSubtotal * taxPercent) / 100
    );

    // Calculate final line total.
    const lineTotal = roundMoney(
      lineSubtotal + lineTax
    );

    return {
      description,
      quantity,
      unitPrice,
      taxPercent,
      lineSubtotal,
      lineTax,
      lineTotal
    };
  });

  // Calculate invoice subtotal.
  const subtotal = roundMoney(
    calculatedItems.reduce(
      (sum, item) => sum + item.lineSubtotal,
      0
    )
  );

  // Calculate total tax.
  const tax = roundMoney(
    calculatedItems.reduce(
      (sum, item) => sum + item.lineTax,
      0
    )
  );

  // Validate discount, shipping, and payment values.
  const safeDiscountValue = validateAmount(
    discountValue,
    "Discount"
  );

  const safeShipping = validateAmount(
    shipping,
    "Shipping"
  );

  const safeAmountPaid = validateAmount(
    amountPaid,
    "Amount paid"
  );

  // Validate discount type.
  if (!["percentage", "fixed"].includes(discountType)) {
    throw new InvoiceCalculationError(
      "Discount type must be percentage or fixed."
    );
  }

  // Percentage discount cannot exceed 100%.
  if (
    discountType === "percentage" &&
    safeDiscountValue > 100
  ) {
    throw new InvoiceCalculationError(
      "Percentage discount cannot exceed 100."
    );
  }

  // Calculate discount amount.
  // Fixed discount cannot exceed the subtotal.
  const discountAmount =
    discountType === "percentage"
      ? roundMoney(
          (subtotal * safeDiscountValue) / 100
        )
      : roundMoney(
          Math.min(safeDiscountValue, subtotal)
        );

  // Calculate final invoice total.
  // Tax is calculated on line items before discount.
  const total = roundMoney(
    subtotal -
      discountAmount +
      tax +
      safeShipping
  );

  // Protect against invalid calculated totals.
  if (!Number.isFinite(total) || total < 0) {
    throw new InvoiceCalculationError(
      "Invoice total is invalid."
    );
  }

  // Payment cannot exceed the invoice total.
  if (safeAmountPaid > total) {
    throw new InvoiceCalculationError(
      "Amount paid cannot exceed the invoice total."
    );
  }

  // Calculate remaining balance.
  const balanceDue = roundMoney(
    total - safeAmountPaid
  );

  // Determine invoice payment status.
  let status = "Pending";

  if (balanceDue === 0) {
    status = "Paid";
  } else if (dueDate) {
    const parsedDueDate = new Date(dueDate);

    if (parsedDueDate.getTime() < Date.now()) {
      status = "Overdue";
    }
  }

  // Return all calculated values.
  // These values are generated by the backend,
  // not trusted from the frontend request.
  return {
    items: calculatedItems,
    subtotal,
    tax,
    discountType,
    discountValue: safeDiscountValue,
    discountAmount,
    shipping: safeShipping,
    total,
    amountPaid: safeAmountPaid,
    balanceDue,
    status
  };
};

export { InvoiceCalculationError };

export default calculateInvoice;
