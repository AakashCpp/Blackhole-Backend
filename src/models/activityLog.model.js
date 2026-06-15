import mongoose from "mongoose";

const activityLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // Aapke User model ka reference
      required: true,
    },
    action: {
      type: String,
      required: true, // e.g., "Started Vulnerability Scan", "System Login"
    },
    target: {
      type: String,
      required: true, // e.g., "192.168.1.55", "MacBook Pro"
    },
    type: {
      type: String,
      enum: ["security", "auth", "report", "account", "system", "alert"],
      required: true,
    },
    ipAddress: String,
    deviceInfo: String, // e.g., "Chrome / Mac OS"
    location: {
      type: String,
      default: "Unknown", // GeoIP se extract karke yahan daalenge
    },
  },
  { timestamps: true }, // createdAt aur updatedAt automatically dega
);

export const ActivityLog = mongoose.model("ActivityLog", activityLogSchema);
