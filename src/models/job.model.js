import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    target: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["web", "vuln", "network", "osint"],
      required: true,
    },
    accessibility: {
      type: String,
      enum: ["public", "private"],
      default: "private",
    },
    status: {
      type: String,
      enum: ["pending", "in-progress", "completed", "failed"],
      default: "pending",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    scanResults: {
      type: [Object], // Mongoose isko as 'Mixed' type treat karega
      default: [], // Default empty object
    },
  },
  { timestamps: true },
);

const Job = mongoose.model("Job", jobSchema);
export default Job;
