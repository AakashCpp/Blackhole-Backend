import express from "express";
import {
  getUserProfile,
  updateProfile,
  getUserDashboardStats,
} from "../controllers/user.controller.js";
import { checkAuthToken } from "../middlewares/checkAuthToken.js";
import { upload } from "../middlewares/multer.middleware.js"; // 👈 Multer Import

const router = express.Router();

// Route: GET /api/users/me
// Pehle 'checkAuthToken' verify karega cookies ko, fir 'getUserProfile' data layega
router.get("/me", checkAuthToken, getUserProfile);

// Get Stats Route
router.get("/stats", checkAuthToken, getUserDashboardStats);

// Update Profile Route
// "profilePicture" wo field name hai jo frontend form-data mein bhejegha
router.put(
  "/update",
  checkAuthToken,
  upload.single("profilePicture"), // 👈 Multer Middleware
  updateProfile,
);

export default router;
