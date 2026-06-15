let totalRequests = 0;
let currentSecondRequests = 0;
let peakRPS = 0;
let latencies = [];
let logs = [];
let graphData = new Array(20).fill(0); // Last 20 seconds RPS
let pathTracker = {}; // To track most hit URLs
let osTracker = {}; // To track Operating Systems
let ipTracker = {}; // To track Top Attack Sources

// Helper function to format big numbers (e.g., 2.4k, 1.5M)
const formatNumber = (num) => {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "k";
  return num.toString();
};

export default class MonitorService {
  static logRequest(data) {
    totalRequests++;
    currentSecondRequests++;
    latencies.push(data.latency);

    // 1. Track requested paths
    pathTracker[data.path] = (pathTracker[data.path] || 0) + 1;

    // 2. Track OS
    osTracker[data.os] = (osTracker[data.os] || 0) + 1;

    // 3. Track IPs (For Top Attack Sources)
    ipTracker[data.ip] = (ipTracker[data.ip] || 0) + 1;

    // 4. Add to logs (keep only top 50 in memory)
    logs.unshift(data);
    if (logs.length > 50) logs.pop();
  }

  static startBroadcasting(io) {
    // Har 1 second me ye loop chalega
    setInterval(() => {
      // Calculate Peak RPS
      if (currentSecondRequests > peakRPS) peakRPS = currentSecondRequests;

      // Calculate Avg Latency
      const avgLatency = latencies.length
        ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
        : 0;

      // Update Graph (shift left, push new second's data)
      graphData.shift();
      graphData.push(currentSecondRequests);

      // Threat logic
      const threatLevel =
        currentSecondRequests > 50
          ? "High"
          : currentSecondRequests > 20
            ? "Medium"
            : "Normal";

      // Calculate Top IPs for Frontend Progress Bars
      const topSources = Object.entries(ipTracker)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([ip, count]) => ({
          ip,
          count: formatNumber(count),
          percent:
            totalRequests > 0 ? Math.round((count / totalRequests) * 100) : 0,
          country: "Auto-Detected",
        }));

      // Prepare payload to send to frontend
      const emitData = {
        stats: {
          totalRequests: formatNumber(totalRequests),
          peakRPS: formatNumber(peakRPS),
          avgLatency: `${avgLatency}ms`,
          threatLevel: threatLevel,
          currentRPS: currentSecondRequests,
        },
        graphData: [...graphData],
        topSources: topSources, // Added IP Tracker Data
        topPaths: Object.entries(pathTracker)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3),
        topOS: Object.entries(osTracker)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3),
        logs: logs.slice(0, 10),
      };

      // Emit through Socket.IO
      io.emit("network-metrics", emitData);

      // Reset per-second counters!
      currentSecondRequests = 0;
      latencies = [];
    }, 1000);
  }
}
