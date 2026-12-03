import User from "../models/User.js";

// Return the authenticated user's account and business profile.
export const getProfile = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    if (!userId) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const user = await User.findById(userId).select("email business");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({
      success: true,
      profile: {
        email: user.email,
        business: user.business?.toObject ? user.business.toObject() : (user.business || {})
      }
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
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    // Update only explicitly supplied, schema-approved fields.
    const allowedFields = ["name", "email", "phone", "address", "taxId", "logoUrl"];
    for (const field of allowedFields) {
      if (business[field] !== undefined) {
        user.business[field] = business[field].trim();
      }
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Business profile updated successfully.",
      profile: {
        email: user.email,
        business: user.business?.toObject ? user.business.toObject() : user.business
      }
    });
  } catch (error) {
    next(error);
  }
};
