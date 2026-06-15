import express from "express";
import {
  analyzeTarget,
  getAllScans,
} from "../controllers/phishing.controller.js";

const router = express.Router();

// POST /api/phishing -> Naya target scan karne ke liye (No Auth required)
// GET /api/phishing -> Saari scan history dekhne ke liye (No Auth required)
router.route("/").post(analyzeTarget).get(getAllScans);

export default router;
