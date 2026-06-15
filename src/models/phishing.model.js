import mongoose from "mongoose";

const phishingSchema = new mongoose.Schema(
  {
    targetType: {
      type: String,
      enum: ["url", "email", "domain"],
      required: true,
      default: "url",
    },
    target: {
      type: String,
      required: true,
      trim: true,
    },
    verdict: {
      type: String,
      enum: ["legitimate", "phished", "suspicious", "pending"],
      default: "pending",
    },
    confidenceScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    analysisDetails: {
      type: mongoose.Schema.Types.Mixed, // Mixed type kyunki isme nested objects aayenge (GSB, VT, BERT etc.)
      default: {},
    },
  },
  { timestamps: true },
);

// Indexing for faster queries on history
phishingSchema.index({ createdAt: -1 });
phishingSchema.index({ createdBy: 1 });

const Phishing = mongoose.model("Phishing", phishingSchema);

export default Phishing;
