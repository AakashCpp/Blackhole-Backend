import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import http from "http"; // IMPORT ADDED
import { Server } from "socket.io"; // IMPORT ADDED

// Route Imports
import authRoutes from "./Routes/auth.routes.js";
import userRoutes from "./Routes/user.routes.js";
import phishingRoutes from "./Routes/phishing.routes.js";
import jobRoutes from "./routes/job.routes.js";
import activityRoutes from "./Routes/activity.routes.js";

// Monitoring Imports
import trafficMonitor from "./middlewares/trafficMonitor.js";
import MonitorService from "./services/monitorService.js"; //IMPORT ADDED (Path check kar lena)

import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

// CORS Setup
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// APPLY MONITORING MIDDLEWARE (Sabse pehle lagana hai)
app.use(trafficMonitor);

// Health Check Route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message:
      "CyberSenitelX: Threat Neutralization Platform API is up and running smoothly! 🚀",
  });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/phishing", phishingRoutes);
app.use("/api/activity", activityRoutes);

// Error Handler (Routes ke baad aana chahiye)
app.use(errorHandler);

// SETUP SOCKET.IO & START BROADCASTING
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  },
});

MonitorService.startBroadcasting(io);

io.on("connection", (socket) => {
  console.log(`🔌 CyberSenitelX Dashboard connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`❌ Dashboard disconnected: ${socket.id}`);
  });
});

export default server;
