import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Paths
const badUrlsPath = path.join(__dirname, "../feeds/bad_urls.json");
const goodUrlsPath = path.join(__dirname, "../feeds/good_urls.json");

// Parse JSON files
const badUrls = JSON.parse(fs.readFileSync(badUrlsPath, "utf-8"));
const goodUrls = JSON.parse(fs.readFileSync(goodUrlsPath, "utf-8"));

export function checkBlacklist(hostname) {
  // Sirf badUrls check hoga kyunki baaki feeds aapne hata diye hain
  const badUrlsEntry = badUrls.includes(hostname);

  if (badUrlsEntry) {
    return {
      verdict: "MALICIOUS",
      source: "Bad URLs",
      details: badUrlsEntry,
    };
  } else {
    return {
      verdict: "CLEAN",
    };
  }
}

export function checkClear(hostname) {
  const goodUrlsEntry = goodUrls.includes(hostname);

  if (goodUrlsEntry) {
    return {
      verdict: "CLEAN",
      source: "Good URLs",
      details: goodUrlsEntry,
    };
  }

  // Ek fallback return hamesha hona chahiye incase URL na mile
  return { verdict: "UNKNOWN" };
}
