import axios from "axios";

// Helper function to pause execution (wait/sleep)
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 1. Check if URL is already scanned (Same as before)
export async function virusTotalCheck(url) {
  try {
    const encodedUrl = Buffer.from(url)
      .toString("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
    const res = await axios.get(
      `https://www.virustotal.com/api/v3/urls/${encodedUrl}`,
      {
        headers: { "x-apikey": process.env.VT_API_KEY },
      },
    );
    const stats = res.data.data.attributes.last_analysis_stats;
    return {
      status: "DONE",
      scanned: true,
      malicious: stats.malicious,
      suspicious: stats.suspicious,
      harmless: stats.harmless,
      undetected: stats.undetected,
    };
  } catch (err) {
    if (err.response?.status === 404)
      return { status: "NOT_FOUND", scanned: false };
    return { status: "ERROR", scanned: false, reason: err.message };
  }
}

// 2. Submit URL for a new scan and return Analysis ID
export async function submitVTScan(url) {
  const res = await axios.post(
    "https://www.virustotal.com/api/v3/urls",
    new URLSearchParams({ url }),
    {
      headers: {
        "x-apikey": process.env.VT_API_KEY,
        "Content-Type": "application/x-www-form-urlencoded",
      },
    },
  );
  // Ye VT ka tracking ID hota hai (e.g., "u-12345abcde-67890")
  return res.data.data.id;
}

// 3. NAYA FUNCTION: Wait and Poll until scan is completed
export async function pollVTAnalysis(analysisId) {
  let isCompleted = false;
  let stats = null;

  // Jab tak complete na ho jaye, loop chalate raho
  while (!isCompleted) {
    // 5 seconds wait karo API ko flood karne se bachne ke liye
    await delay(5000);

    const res = await axios.get(
      `https://www.virustotal.com/api/v3/analyses/${analysisId}`,
      { headers: { "x-apikey": process.env.VT_API_KEY } },
    );

    const status = res.data.data.attributes.status; // "queued", "in-progress", "completed"

    if (status === "completed") {
      isCompleted = true;
      stats = res.data.data.attributes.stats;
    }
  }

  return {
    status: "DONE",
    scanned: true,
    malicious: stats.malicious,
    suspicious: stats.suspicious,
    harmless: stats.harmless,
    undetected: stats.undetected,
  };
}
