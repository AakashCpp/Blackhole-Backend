import ScannerService from "../services/job.service.js";
import Job from "../models/job.model.js";
import User from "../models/user.model.js";
import { logUserActivity } from "../services/activityLogger.js";

// 1. CREATE & START SCAN JOB (Updated Logic)
export const createScanJob = async (req, res) => {
  console.log("🚀 Initializing CyberSentinel X Scan Job (BLOCKING MODE)");

  let { title, target, type, accessibility = "private" } = req.body;
  const createdBy = req.user ? req.user._id : null;

  if (!title || !target || !type) {
    return res.status(400).json({
      success: false,
      message: "Title, target, and type are required",
    });
  }

  if (!target.startsWith("http")) target = "http://" + target;

  try {
    if (createdBy) {
      await logUserActivity(
        req,
        createdBy,
        `Initiated ${type.toUpperCase()} Scan`,
        target,
        "security",
      );
    }

    let scanResult;
    if (type === "web") {
      scanResult = await ScannerService.runWebScan(target);
    } else if (type === "vuln") {
      scanResult = await ScannerService.runZapScan(target);
    } else {
      return res.status(400).json({ error: "Invalid scan type" });
    }

    const job = new Job({
      title,
      target,
      type,
      accessibility,
      status: "completed",
      createdBy,
      scanResults: [scanResult],
    });

    await job.save();
    console.log(`Job Created & Saved | ID: ${job._id}`);

    if (createdBy) {
      await User.findByIdAndUpdate(createdBy, {
        $push: { jobs: job._id },
        $inc: { totalJobs: 1 },
      });
      await logUserActivity(
        req,
        createdBy,
        `${type.toUpperCase()} Scan Completed`,
        title,
        "report",
      );
    }

    // FINAL RESPONSE
    return res.status(200).json({
      success: true,
      message: "Scan completed successfully",
      jobId: job._id,
      data: scanResult,
    });
  } catch (error) {
    console.error("❌ Scan Failed:", error);
    if (createdBy) {
      await logUserActivity(req, createdBy, `Scan Failed`, title, "alert");
    }

    return res.status(500).json({
      success: false,
      message: "Scan failed",
      error: error.message,
    });
  }
};

// 2. FETCH ALL PUBLIC JOBS (For Feed)
export const getPublicJobs = async (req, res) => {
  try {
    const publicJobs = await Job.find({
      accessibility: "public",
      status: "completed",
    })
      .sort({ createdAt: -1 })
      .populate("createdBy", "name username avatar")
      .limit(50);

    res
      .status(200)
      .json({ success: true, count: publicJobs.length, data: publicJobs });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Failed to fetch public jobs", details: error.message });
  }
};

// 3. FETCH USER'S CREATED JOBS (For Dashboard)
export const getUserJobs = async (req, res) => {
  try {
    const userId = req.user._id;

    const userJobs = await Job.find({ createdBy: userId }).sort({
      createdAt: -1,
    });

    res
      .status(200)
      .json({ success: true, count: userJobs.length, data: userJobs });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Failed to fetch your jobs", details: error.message });
  }
};

// 4. FETCH JOB BY ID AND TYPE (For Detail Page)
export const getJobByIdAndType = async (req, res) => {
  try {
    const { id, type } = req.params;

    // 🔴 findById ki jagah findOne use karenge taaki dono conditions match hon
    const job = await Job.findOne({ _id: id, type: type }).populate(
      "createdBy",
      "name username",
    );

    if (!job) {
      return res
        .status(404)
        .json({ error: `Job not found with ID: ${id} and Type: ${type}` });
    }

    // 🔒 Authorization check for private jobs
    if (job.accessibility === "private") {
      if (
        !req.user ||
        job.createdBy._id.toString() !== req.user._id.toString()
      ) {
        return res
          .status(403)
          .json({ error: "You are not authorized to view this private job" });
      }
    }

    // ✅ Send data to frontend
    res.status(200).json({ success: true, data: job });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Failed to fetch job details", details: error.message });
  }
};
