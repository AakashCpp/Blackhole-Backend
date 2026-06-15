import axios from "axios";

export async function googleSafeBrowsingCheck(url) {
  let verdict = "UNKNOWN";
  let info = null;

  try {
    const res = await axios.post(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${process.env.GOOGLE_SAFE_BROWSING_KEY}`,
      {
        client: { clientId: "cybersentinel-x", clientVersion: "1.0.0" },
        threatInfo: {
          threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"], // Added Unwanted Software
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: [{ url }],
        },
      },
    );

    if (res.data.matches && res.data.matches.length > 0) {
      verdict = "MALICIOUS";
      info = res.data.matches;
    } else {
      verdict = "CLEAN";
      info = "No threats found";
    }
  } catch (e) {
    verdict = "UNKNOWN";
    info = "GSB error: " + e.message;
  }

  return { verdict, info };
}
