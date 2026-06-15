import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { sendEmail } from "../utils/sendEmail.js";

// 1. REGISTER
export const registerUser = async (userData) => {
  const { name, username, email, password, role } = userData;

  const existingUser = await User.findOne({ $or: [{ email }, { username }] });
  if (existingUser)
    throw new Error("User with this email or username already exists.");

  const verificationToken = crypto.randomBytes(32).toString("hex");

  // Mongoose will automatically hash the password before saving
  const newUser = await User.create({
    name,
    username,
    email,
    password,
    role: role || "student", // Default role
    verificationToken,
    isVerified: false,
  });

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const verifyUrl = `${frontendUrl}/verify-email?token=${verificationToken}`;

  const emailHtml = `
    <div style="font-family: sans-serif; color: #333; max-w-md; margin: 0 auto;">
      <h2 style="color: #ea580c;">Welcome to Blackhole / CyberSentinel X, ${name}!</h2>
      <p>We are thrilled to have you on board. You're just one step away from accessing your dashboard.</p>
      <p>Please verify your email address by clicking the secure link below:</p>
      <a href="${verifyUrl}" style="display: inline-block; padding: 10px 20px; background-color: #ea580c; color: #fff; text-decoration: none; border-radius: 5px; margin-top: 15px;">Verify My Account</a>
      <p style="margin-top: 30px; font-size: 12px; color: #888;">If you did not request this registration, please safely ignore this email.</p>
    </div>
  `;

  try {
    await sendEmail({
      to: newUser.email,
      subject: "Verify your Account",
      html: emailHtml,
    });
  } catch (emailError) {
    await User.findByIdAndDelete(newUser._id);
    throw new Error("Failed to send verification email. Please try again.");
  }

  return { user: newUser };
};

// 2. VERIFY EMAIL
export const verifyUserEmail = async (token) => {
  const user = await User.findOne({ verificationToken: token });
  if (!user) throw new Error("Invalid or expired verification token");

  user.isVerified = true;
  user.verificationToken = undefined;
  await user.save();
  return user;
};

// 3. LOGIN
export const loginUser = async (email, password) => {
  const user = await User.findOne({ email }).select("+password");

  if (!user) throw new Error("Invalid email or password");
  if (!user.isVerified)
    throw new Error("Please verify your email before logging in");

  // Using our custom model method to compare password
  const isMatch = await user.matchPassword(password);
  if (!isMatch) throw new Error("Invalid email or password");

  // Dual Tokens generation
  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
    expiresIn: "15m",
  });
  const refreshToken = jwt.sign(
    { userId: user._id },
    process.env.REFRESH_JWT_SECRET,
    { expiresIn: "7d" },
  );

  return {
    user: {
      id: user._id,
      name: user.name,
      username: user.username,
      role: user.role,
      email: user.email,
      profilePicture: user.profilePicture,
    },
    token,
    refreshToken,
  };
};

// 4. FORGOT PASSWORD
export const forgotPasswordService = async (email) => {
  const user = await User.findOne({ email });
  if (!user) return true;

  const resetToken = crypto.randomBytes(32).toString("hex");
  user.resetPasswordToken = resetToken;
  user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
  await user.save();

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  await sendEmail({
    to: user.email,
    subject: "CyberSentinel X - Password Reset",
    html: `<p>Click here to reset your password: <a href="${resetUrl}">Reset Password</a></p>`,
  });

  return true;
};

// 5. RESET PASSWORD
export const resetPasswordService = async (token, newPassword) => {
  const user = await User.findOne({
    resetPasswordToken: token,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) throw new Error("Invalid or expired password reset token");

  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  return user;
};
