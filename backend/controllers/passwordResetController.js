import {
  requestPasswordReset,
  resetPassword
} from "../services/passwordResetService.js";

export const forgotPassword = async (req, res) => {
  const result = await requestPasswordReset(req.body.email);
  return res.status(200).json({ success: true, message: result.message });
};

export const resetPasswordController = async (req, res) => {
  await resetPassword(req.body.token, req.body.password, res);
  return res.status(200).json({
    success: true,
    message: "Password reset successful. Please sign in again."
  });
};
