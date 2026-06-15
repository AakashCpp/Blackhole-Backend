import express from "express";
import { checkAuthToken } from "../middlewares/checkAuthToken.js";
import {
  createScanJob,
  getPublicJobs,
  getUserJobs,
  getJobByIdAndType,
} from "../controllers/job.controller.js";

const router = express.Router();

router.get("/public", getPublicJobs);

router.post("/run", checkAuthToken, createScanJob);
router.get("/my-jobs", checkAuthToken, getUserJobs);

router.get("/:type/:id", checkAuthToken, getJobByIdAndType);

export default router;
