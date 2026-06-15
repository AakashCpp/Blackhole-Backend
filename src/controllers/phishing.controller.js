import {
  createPhishingUrlScanService,
  allScanRes,
} from "../services/phishing.service.js";

// 1. CREATE SCAN CONTROLLER
export const analyzeTarget = async (req, res, next) => {
  try {
    // Service ko call karke scan run aur save karwao (No userId needed)
    const scanRecord = await createPhishingUrlScanService(req.body);

    res.status(201).json({
      success: true,
      message: "Target analyzed successfully",
      data: scanRecord,
    });
  } catch (error) {
    next(error);
  }
};

// 2. GET ALL SCANS CONTROLLER
export const getAllScans = async (req, res, next) => {
  try {
    // Service call jo bina kisi user involvement ke saare results layegi
    const history = await allScanRes();

    res.status(200).json({
      success: true,
      count: history.length,
      data: history,
    });
  } catch (error) {
    next(error);
  }
};
