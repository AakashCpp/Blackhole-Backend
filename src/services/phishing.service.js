import Phishing from "../models/phishing.model.js";
import {
  virusTotalCheck,
  submitVTScan,
  pollVTAnalysis,
} from "../utils/multiscanner.js";
import { googleSafeBrowsingCheck } from "../utils/googleSafeBrowsing.js";
import { bertCheck } from "../utils/bertCheck.js";
import { checkBlacklist, checkClear } from "../utils/blacklist.js";

// 1. CREATE PHISHING SCAN
export const createPhishingUrlScanService = async (scanData) => {
  const { targetType, target } = scanData;

  let finalVerdict = "pending";
  let finalConfidence = 0;
  let combinedAnalysis = {};

  try {
    if (targetType === "url") {
      // Hostname Extraction for Local Blacklist/Whitelist
      let hostname = target;
      try {
        hostname = new URL(
          target.startsWith("http") ? target : `http://${target}`,
        ).hostname;
      } catch (e) {
        hostname = target;
      }

      // Synchronous Local Checks
      const whitelistResult = checkClear(hostname);
      const blacklistResult = checkBlacklist(hostname);

      // Asynchronous API Checks (Wrapped in try-catch to prevent app crash if one API fails)
      let gsbResult, vtCheckResult, bertResult;
      try {
        [gsbResult, vtCheckResult, bertResult] = await Promise.all([
          googleSafeBrowsingCheck(target),
          virusTotalCheck(target),
          bertCheck(target),
        ]);
      } catch (apiError) {
        console.error("External API Check Failed:", apiError.message);
        throw new Error(
          "One or more threat intelligence APIs failed to respond.",
        );
      }

      let vtFinalStats = null;

      // VT Polling Logic
      if (vtCheckResult.status === "NOT_FOUND") {
        const analysisId = await submitVTScan(target);
        vtFinalStats = await pollVTAnalysis(analysisId);
      } else if (vtCheckResult.status === "DONE") {
        vtFinalStats = vtCheckResult;
      }

      // Combine Results
      combinedAnalysis = {
        localFeeds:
          blacklistResult.verdict === "MALICIOUS"
            ? blacklistResult
            : whitelistResult,
        googleSafeBrowsing: gsbResult,
        virusTotal: vtFinalStats || {
          status: "ERROR",
          reason: "VT Scan Failed",
        },
        bertAi: bertResult,
      };

      // --- VERDICT LOGIC ---
      const isLocalMalicious = blacklistResult.verdict === "MALICIOUS";
      const isGSBMalicious = gsbResult.verdict === "MALICIOUS";
      const isVTMalicious = vtFinalStats && vtFinalStats.malicious > 0;
      const isBERTMalicious = bertResult?.prediction === "phishing";

      if (
        whitelistResult.verdict === "CLEAN" &&
        !isGSBMalicious &&
        !isVTMalicious
      ) {
        finalVerdict = "legitimate";
        finalConfidence = 100;
      } else if (
        isLocalMalicious ||
        isGSBMalicious ||
        isVTMalicious ||
        isBERTMalicious
      ) {
        finalVerdict = "phished";

        let caughtCount = 0;
        if (isLocalMalicious) caughtCount++;
        if (isGSBMalicious) caughtCount++;
        if (isVTMalicious) caughtCount++;
        if (isBERTMalicious) caughtCount++;

        if (caughtCount >= 3) finalConfidence = 100;
        else if (caughtCount === 2) finalConfidence = 90;
        else finalConfidence = 80;
      } else if (vtFinalStats && vtFinalStats.suspicious > 0) {
        finalVerdict = "suspicious";
        finalConfidence = 60;
      } else if (
        !isLocalMalicious &&
        !isGSBMalicious &&
        (!vtFinalStats || vtFinalStats.harmless > 0) &&
        bertResult?.prediction === "safe" // or "legitimate" depending on your AI output
      ) {
        finalVerdict = "legitimate";
        finalConfidence = 95;
      } else {
        finalVerdict = "pending";
        finalConfidence = 0;
      }
    }

    // Save to MongoDB
    const newScan = await Phishing.create({
      targetType,
      target,
      verdict: finalVerdict,
      confidenceScore: finalConfidence,
      analysisDetails: combinedAnalysis,
    });

    return newScan;
  } catch (error) {
    console.error("❌ Service Error (createPhishingUrlScanService):", error);
    throw error; // Throwing error to the controller so it can send a 500 response
  }
};

// GET ALL SCANS (Fetch strictly scan results without user details)
export const allScanRes = async () => {
  try {
    // Sirf Phishing collection se saara data layenge, latest pehle
    const history = await Phishing.find().sort({ createdAt: -1 });

    return history;
  } catch (error) {
    console.error("❌ Service Error (allScanRes):", error);
    throw error;
  }
};
