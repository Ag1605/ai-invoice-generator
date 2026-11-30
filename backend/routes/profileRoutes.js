
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import {
  originMiddleware,
  csrfMiddleware
} from "../middleware/csrfMiddleware.js";

import { validate } from "../middleware/validateMiddleware.js";

import {
  updateBusinessProfileSchema
} from "../validators/profileValidators.js";

import {
  getProfile,
  updateBusinessProfile
} from "../controllers/profileController.js";

const router = express.Router();

// All profile endpoints require authentication.
router.use(authMiddleware);

// Get account and business information.
router.get("/", getProfile);

// Update business information.
router.patch(
  "/business",
  originMiddleware,
  csrfMiddleware,
  validate(updateBusinessProfileSchema),
  updateBusinessProfile
);

export default router;
