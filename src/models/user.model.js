import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxLength: 50,
    },
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[a-zA-Z0-9_]+$/,
        "Username can only contain letters, numbers, and underscores",
      ],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email address",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },
    profilePicture: {
      type: String,
      default: "https://api.dicebear.com/7.x/avataaars/svg?seed=Cyber",
    },

    // --- PROFILE INFO (Modified to match Frontend) ---
    role: {
      type: String,
      default: "Cybersecurity Enthusiast",
      trim: true,
      // Enum hataya taaki user 'Lead Penetration Tester' jaisa custom role daal sake
    },
    company: {
      // 'org' ko 'company' me badal diya
      type: String,
      trim: true,
      default: "",
    },
    location: {
      // Nayi field add ki
      type: String,
      trim: true,
      default: "",
    },
    bio: {
      // 'description' ko 'bio' me badal diya
      type: String,
      maxLength: 500,
      default: "",
    },
    skills: {
      // Skills array add kiya (Radar chart ke liye zaroori)
      type: [String],
      default: [],
    },
    urls: {
      website: { type: String, default: "" },
      github: { type: String, default: "" },
      linkedin: { type: String, default: "" },
      leetcode: { type: String, default: "" },
      instagram: { type: String, default: "" }, // 'I' ko lowercase kiya
    },
    stats: {
      // Naya object add kiya frontend ke cards ke liye
      scans: { type: Number, default: 0 },
      issuesFixed: { type: Number, default: 0 },
      reputation: { type: String, default: "Newbie" },
    },

    // --- SYSTEM & ACTIVITY INFO ---
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationToken: {
      type: String,
    },
    resetPasswordToken: {
      type: String,
    },
    resetPasswordExpire: {
      type: Date,
    },
    jobs: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Job",
      },
    ],
    totalJobs: {
      type: Number,
      default: 0,
    },
    dailyActivity: [
      {
        date: { type: String }, // Format: "YYYY-MM-DD"
        count: { type: Number, default: 0 },
      },
    ],
  },
  {
    timestamps: true,
  },
);

// Pre-save hook: Automatically hash password before saving to database
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});
// Custom method: Compare entered password with hashed password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
