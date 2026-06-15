import {
  registerUser,
  verifyUserEmail,
  loginUser,
  forgotPasswordService,
  resetPasswordService,
} from "../services/auth.service.js";
import { logUserActivity } from "../services/activityLogger.js";

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
});

// ---------------- REGISTER ----------------
export const register = async (req, res, next) => {
  try {
    console.log("REGISTER BODY:", req.body);

    const result = await registerUser(req.body);

    if (result.user) {
      await logUserActivity(
        req,
        result.user._id,
        "Account Registered",
        "Email Verification Sent",
        "account",
      );
    }

    return res.status(201).json({
      success: true,
      message: "Registration successful. Please check your email.",
      data: result,
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error.message);
    return next(error); // ✅ global error handler handle karega
  }
};

// ---------------- VERIFY EMAIL ----------------
export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.body;

    const user = await verifyUserEmail(token);

    if (user) {
      await logUserActivity(
        req,
        user._id,
        "Email Verified",
        "Account Activation",
        "account",
      );
    }

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now login.",
    });
  } catch (error) {
    return next(error);
  }
};

// ---------------- LOGIN ----------------
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await loginUser(email, password);

    // Cookies set
    res.cookie("token", result.token, getCookieOptions());
    res.cookie("refreshToken", result.refreshToken, getCookieOptions());

    await logUserActivity(
      req,
      result.user.id,
      "System Login",
      "Web Dashboard",
      "auth",
    );

    return res.status(200).json({
      success: true,
      message: "Logged in successfully",
      user: result.user,
    });
  } catch (error) {
    return next(error);
  }
};

// ---------------- LOGOUT ----------------
export const logout = async (req, res, next) => {
  try {
    if (req.user && req.user._id) {
      await logUserActivity(
        req,
        req.user._id,
        "System Logout",
        "Session Terminated",
        "auth",
      );
    }

    res.cookie("token", "", { ...getCookieOptions(), expires: new Date(0) });
    res.cookie("refreshToken", "", {
      ...getCookieOptions(),
      expires: new Date(0),
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    return next(error);
  }
};

// ---------------- FORGOT PASSWORD ----------------
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    await forgotPasswordService(email);

    return res.status(200).json({
      success: true,
      message: "If the email is registered, a reset link has been sent.",
    });
  } catch (error) {
    return next(error);
  }
};

// ---------------- RESET PASSWORD ----------------
export const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    const user = await resetPasswordService(token, newPassword);

    if (user) {
      await logUserActivity(
        req,
        user._id,
        "Password Changed",
        "Security Settings",
        "alert",
      );
    }

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now log in.",
    });
  } catch (error) {
    return next(error);
  }
};
