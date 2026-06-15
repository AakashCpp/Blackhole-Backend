import axios from "axios";

export async function bertCheck(url) {
  try {
    const res = await axios.post(
      "http://127.0.0.1:5000/predict",
      { url },
      { timeout: 8000 }, // 8 second se zyada time laga toh error de dega
    );

    const prediction = res.data?.prediction;

    if (!prediction) {
      return { status: "ERROR", reason: "Invalid BERT response" };
    }

    return {
      status: "DONE",
      prediction, // "phishing" | "safe"
    };
  } catch (err) {
    return {
      status: "ERROR",
      reason: err.message,
    };
  }
}
