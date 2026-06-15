import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

export const checkAuthToken = async (req, res, next) => {
  try {
    // 1. Get tokens from cookies
    const token = req.cookies?.token;
    const refreshToken = req.cookies?.refreshToken; // Fixed typo

    // 2. If NO tokens exist at all
    if (!token && !refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Authorization denied. Please login.",
      });
    }

    try {
      // 3. Try verifying the Access Token first
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        // Fetch user and attach to req (excluding password)
        req.user = await User.findById(decoded.userId).select("-password");
        return next(); // Success! Go to controller
      }
    } catch (err) {
      // Agar token expire ho gaya hai, toh yahan aayega aur hum niche refresh logic chalayenge
      console.log("Access token expired/invalid, attempting refresh...");
    }

    // 4. If we are here, Access Token is expired or missing. Let's check Refresh Token.
    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please login again.",
      });
    }

    // Verify the Refresh Token
    const refreshDecoded = jwt.verify(
      refreshToken,
      process.env.REFRESH_JWT_SECRET,
    );

    // 5. Generate NEW Tokens
    const newToken = jwt.sign(
      { userId: refreshDecoded.userId },
      process.env.JWT_SECRET,
      { expiresIn: "15m" },
    );
    const newRefreshToken = jwt.sign(
      { userId: refreshDecoded.userId },
      process.env.REFRESH_JWT_SECRET,
      { expiresIn: "7d" },
    );

    // 6. Set updated cookies
    const cookieOptions = {
      httpOnly: true, // Prevents JS access (XSS protection)
      secure: process.env.NODE_ENV === "production", // HTTPS only in production
      sameSite: "strict", // CSRF protection
    };

    res.cookie("token", newToken, cookieOptions);
    res.cookie("refreshToken", newRefreshToken, cookieOptions);

    // 7. Attach user to request and proceed
    req.user = await User.findById(refreshDecoded.userId).select("-password");
    next();
  } catch (error) {
    // Agar Refresh Token bhi expire ya manipulate ho gaya hai
    return res.status(401).json({
      success: false,
      message: "Authentication failed. Both tokens expired. Must login.",
    });
  }
};
