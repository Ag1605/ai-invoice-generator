
import User from "../models/User.js";

// Return the authenticated user's account and business profile.
export const getProfile = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const user = await User.findById(userId).select("email profile");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      profile: {
        email: user.email,
        business: user.profile?.business || {},
      },
    });
  } catch (error) {
    next(error);
  }
};

// Update only the authenticated user's business profile.
export const updateBusinessProfile = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id || req.user?.userId;
    const { business } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const allowedFields = [
      "name",
      "email",
      "phone",
      "address",
      "taxId",
    ];

    const safeBusiness = {};

    for (const field of allowedFields) {
      if (typeof business?.[field] === "string") {
        safeBusiness[field] = business[field].trim();
      }
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          "profile.business": safeBusiness,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("email profile");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Business profile updated successfully.",
      profile: {
        email: user.email,
        business: user.profile?.business || {},
      },
    });
  } catch (error) {
    next(error);
  }
};
