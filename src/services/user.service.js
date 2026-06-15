import User from "../models/user.model.js";

// GET PROFILE SERVICE
export const getUserProfileService = async (userId) => {
  const user = await User.findById(userId).populate("jobs").select("-password");

  if (!user) {
    throw new Error("User not found");
  }

  return user.toObject();
};

// UPDATE PROFILE SERVICE (Strictly Allowed Fields & Mapped to Schema)
export const updateUserProfileService = async (userId, bodyData, file) => {
  console.log(bodyData);

  const updatePayload = {};

  if (bodyData.name !== undefined) updatePayload.name = bodyData.name;
  if (bodyData.username !== undefined)
    updatePayload.username = bodyData.username;
  if (bodyData.location !== undefined)
    updatePayload.location = bodyData.location;
  if (bodyData.role !== undefined) updatePayload.role = bodyData.role;

  // Naye direct mappings jo schema se match karte hain
  if (bodyData.company !== undefined) updatePayload.company = bodyData.company;
  if (bodyData.bio !== undefined) updatePayload.bio = bodyData.bio;

  // 3. Handle URLs / Social Links
  // 🚨 FIX: Frontend ab 'urls' bhej raha hai, usko parse karna padega
  if (bodyData.urls) {
    try {
      // typeof check to avoid JSON.parse error if it's already an object
      const links =
        typeof bodyData.urls === "string"
          ? JSON.parse(bodyData.urls)
          : bodyData.urls;

      if (links.github !== undefined)
        updatePayload["urls.github"] = links.github;
      if (links.linkedin !== undefined)
        updatePayload["urls.linkedin"] = links.linkedin;
      if (links.leetcode !== undefined)
        updatePayload["urls.leetcode"] = links.leetcode;
      if (links.instagram !== undefined)
        updatePayload["urls.instagram"] = links.instagram; // Note: Capital 'I' for your schema
      if (links.website !== undefined)
        updatePayload["urls.website"] = links.website;
    } catch (error) {
      console.error("Error parsing urls from frontend FormData:", error);
    }
  }

  // 4. Handle Skills Array
  // 🚨 FIX: FormData me array comma-separated string ban jata hai
  if (bodyData.skills) {
    if (Array.isArray(bodyData.skills)) {
      updatePayload.skills = bodyData.skills;
    } else if (typeof bodyData.skills === "string") {
      // "React,Node.js" -> ["React", "Node.js"]
      updatePayload.skills = bodyData.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  // 5. Handle Multer Profile Picture
  if (file && file.path) {
    updatePayload.profilePicture = file.path;
  }

  console.log("Final Update Payload going to Mongoose:", updatePayload);

  // Update Database
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: updatePayload },
    { returnDocument: "after", runValidators: true }, // Mongoose Warning Fixed
  ).select("-password -verificationToken -resetPasswordToken");

  if (!updatedUser) throw new Error("User not found");

  return updatedUser.toObject();
};

// USER STATS & PERFORMANCE MATRIX SERVICE (No changes needed here)
export const userStats = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  const todayStr = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  const activities = user.dailyActivity || [];

  // 1. Total Scans & Today's Scans
  const totalScans = user.totalJobs || 0;
  const todayActivity = activities.find((a) => a.date === todayStr);
  const todaysScans = todayActivity ? todayActivity.count : 0;

  // 2. Streak & Max Streak Calculation Logic
  let currentStreak = 0;
  let maxStreak = 0;
  let tempStreak = 0;
  let prevDateObj = null;

  const sortedDates = [...new Set(activities.map((a) => a.date))].sort();

  for (const dateStr of sortedDates) {
    const dateObj = new Date(dateStr);

    if (!prevDateObj) {
      tempStreak = 1;
    } else {
      const diffTime = Math.abs(dateObj - prevDateObj);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
    }

    if (tempStreak > maxStreak) maxStreak = tempStreak;
    prevDateObj = dateObj;
  }

  // Calculate CURRENT Streak
  const yesterdayStr = new Date(Date.now() - 86400000)
    .toISOString()
    .split("T")[0];
  if (sortedDates.includes(todayStr) || sortedDates.includes(yesterdayStr)) {
    currentStreak = tempStreak;
  } else {
    currentStreak = 0; // Streak toot chuki hai
  }

  // 3. Performance Matrix Data
  const mountainGradData = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().split("T")[0];

    const record = activities.find((a) => a.date === dateKey);
    mountainGradData.push({
      date: dateKey,
      count: record ? record.count : 0,
    });
  }

  return {
    totalScans,
    todaysScans,
    currentStreak,
    maxStreak,
    performanceMatrix: mountainGradData,
  };
};
