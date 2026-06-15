import express from "express";
import { getDashboardData } from "../controllers/activity.controller.js";
import { checkAuthToken } from "../middlewares/checkAuthToken.js";

const router = express.Router();

router.get("/dashboard", checkAuthToken, getDashboardData);

export default router;
