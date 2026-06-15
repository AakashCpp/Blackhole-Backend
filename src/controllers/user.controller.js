import {
  getUserProfileService,
  updateUserProfileService,
  userStats,
} from "../services/user.service.js"; // 👈 Combined Imports
import { logUserActivity } from "../services/activityLogger.js";

// 1. GET USER PROFILE CONTROLLER
export const getUserProfile = async (req, res, next) => {
  try {
    // req.user hamare 'checkAuthToken' middleware se aa raha hai
    const userId = req.user._id;

    const userProfile = await getUserProfileService(userId);

    res.status(200).json({
      success: true,
      data: userProfile,
    });
  } catch (error) {
    next(error);
  }
};

// 2. UPDATE PROFILE CONTROLLER
// Note: Route me multer lagana zaroori hai -> router.put("/profile", upload.single("profilePicture"), updateProfile);
export const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Pass userId, request body (text fields), and request file (multer image)
    const updatedUser = await updateUserProfileService(
      userId,
      req.body,
      req.file,
    );

    // 👉 SMART LOGGING: Pata lagao ki kya update hua hai
    const actionName = req.file ? "Avatar Updated" : "Profile Updated";
    const targetName = req.file ? "Profile Picture" : "Account Details";

    // LOG ACTIVITY
    await logUserActivity(req, userId, actionName, targetName, "account");

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

// 3. GET USER STATS CONTROLLER (For Dashboard)
export const getUserDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const statsData = await userStats(userId);

    res.status(200).json({
      success: true,
      message: "Stats fetched successfully",
      data: statsData,
    });
  } catch (error) {
    next(error);
  }
};
