
import mongoose from "mongoose";

const businessSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: 150,
      default: ""
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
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
      trim: true,
      default: ""
    }
  },
  {
    _id: false
  }
);

const userSchema = new mongoose.Schema(
  {
    // Personal information
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      index: true
    },

    // Never return password in normal queries.
    password: {
      type: String,
      required: true,
      select: false
    },

    // Business profile
    business: {
      type: businessSchema,
      default: () => ({})
    },

    // Email verification
    isEmailVerified: {
      type: Boolean,
      default: false
    },

    emailVerificationTokenHash: {
      type: String,
      select: false,
      default: undefined
    },

    emailVerificationExpiresAt: {
      type: Date,
      select: false,
      default: undefined
    },

    // Password reset
    passwordResetTokenHash: {
      type: String,
      select: false,
      default: undefined
    },

    passwordResetExpiresAt: {
      type: Date,
      select: false,
      default: undefined
    },

    passwordChangedAt: {
      type: Date,
      default: null
    }
  },

  {
    timestamps: true,
    versionKey: false
  }
);

// Normalize email before validation and saving.
userSchema.pre("validate", function () {
  if (this.email) {
    this.email = this.email.trim().toLowerCase();
  }
});

const User = mongoose.model("User", userSchema);

export default User;
