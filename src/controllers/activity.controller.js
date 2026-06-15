import { ActivityLog } from "../models/activityLog.model.js";
import * as uaParserModule from "ua-parser-js";

const UAParser =
  uaParserModule.UAParser || uaParserModule.default || uaParserModule;

export const getDashboardData = async (req, res) => {
  try {
    // 👉 FIX: Using _id as per your middleware
    const userId = req.user._id;

    // 1. Fetch Recent Logs
    const rawLogs = await ActivityLog.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(50);

    const logs = rawLogs.map((log) => ({
      id: log._id,
      action: log.action,
      target: log.target,
      type: log.type,
      time: new Date(log.createdAt).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      date:
        log.createdAt.toDateString() === new Date().toDateString()
          ? "Today"
          : "Yesterday",
    }));

    // 2. Calculate Stats Overview
    const totalActions = await ActivityLog.countDocuments({ user: userId });
    const scansRun = await ActivityLog.countDocuments({
      user: userId,
      type: "security",
    });
    const reportsExported = await ActivityLog.countDocuments({
      user: userId,
      type: "report",
    });

    const stats = [
      {
        label: "Total Actions",
        value: totalActions.toString(),
        change: "+12%",
        icon: "Activity",
      },
      { label: "Time Active", value: "42h", change: "+5%", icon: "Clock" },
      {
        label: "Scans Run",
        value: scansRun.toString(),
        change: "+8%",
        icon: "Zap",
      },
      {
        label: "Reports Exported",
        value: reportsExported.toString(),
        change: "+2%",
        icon: "FileText",
      },
    ];

    // 3. Tools Usage Distribution
    const toolUsage = [
      {
        name: "Web Scanner",
        val: totalActions ? Math.round((scansRun / totalActions) * 100) : 0,
        color: "bg-blue-500",
      },
      {
        name: "Phishing Detect",
        val: totalActions
          ? Math.round((reportsExported / totalActions) * 100)
          : 0,
        color: "bg-rose-500",
      },
      {
        name: "System & Auth",
        val: totalActions
          ? Math.round(
              ((totalActions - scansRun - reportsExported) / totalActions) *
                100,
            )
          : 0,
        color: "bg-emerald-500",
      },
    ];

    // 4. Current Session Info
    const parser = new UAParser(req.headers["user-agent"]);
    const result = parser.getResult();
    let currentIp =
      req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
    if (currentIp.includes("::ffff:"))
      currentIp = currentIp.split("::ffff:")[1];

    const sessionInfo = {
      ip: currentIp,
      location: "Indore, IN",
      device: `${result.browser?.name || "Unknown"} / ${result.os?.name || "Unknown OS"}`,
    };

    res.status(200).json({
      success: true,
      data: {
        logs,
        stats,
        toolUsage,
        sessionInfo,
      },
    });
  } catch (error) {
    console.error("Dashboard Data Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};
