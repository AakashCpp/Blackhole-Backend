import * as uaParserModule from "ua-parser-js";
import MonitorService from "../services/monitorService.js";

// Safe constructor extraction
const UAParser =
  uaParserModule.UAParser || uaParserModule.default || uaParserModule;

const trafficMonitor = (req, res, next) => {
  const start = Date.now();

  // Parse User Agent for Browser & OS
  // yahan optional chaining (?.) use ki hai taaki server crash na ho
  const parser = new UAParser(req.headers["user-agent"]);
  const result = parser.getResult();
  const osName = result.os?.name || "Unknown OS";
  const browserName = result.browser?.name || "Unknown Browser";

  // Extract IP
  let ip =
    req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
  if (ip.includes("::ffff:")) ip = ip.split("::ffff:")[1];

  res.on("finish", () => {
    const latency = Date.now() - start;
    const size = res.getHeader("content-length") || 0;

    // Send everything to the Brain (MonitorService)
    MonitorService.logRequest({
      id: Date.now() + Math.random().toString(36).substring(2, 7),
      time: new Date().toLocaleTimeString("en-US", { hour12: false }),
      ip: ip,
      country: "Auto", // GeoIP can be added later here
      path: req.originalUrl,
      method: req.method,
      status: res.statusCode >= 400 ? "Blocked" : "Allowed",
      code: res.statusCode,
      latency: latency,
      os: osName,
      browser: browserName,
      sizeBytes: size,
    });
  });

  next();
};

export default trafficMonitor;
