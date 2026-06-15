import { ActivityLog } from "../models/activityLog.model.js";
import * as uaParserModule from "ua-parser-js";

const UAParser =
  uaParserModule.UAParser || uaParserModule.default || uaParserModule;

export const logUserActivity = async (req, user_id, action, target, type) => {
  try {
    const parser = new UAParser(req.headers["user-agent"]);
    const result = parser.getResult();
    const deviceInfo = `${result.browser?.name || "Unknown"} / ${result.os?.name || "Unknown OS"}`;

    let ip =
      req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
    if (ip.includes("::ffff:")) ip = ip.split("::ffff:")[1];

    await ActivityLog.create({
      user: user_id, // Receives req.user._id
      action,
      target,
      type,
      ipAddress: ip,
      deviceInfo,
      location: "Indore, IN",
    });
  } catch (error) {
    console.error("Critical Activity Log Error:", error);
  }
};
