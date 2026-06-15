import axios from "axios";

class ScannerService {
  // WEB SCAN (Render / FastAPI)
  async runWebScan(url) {
    const WEB_SCAN_API = process.env.WEB_SCAN_API_URL;
    try {
      console.log("WEB SCAN API:", WEB_SCAN_API);
      console.log("TARGET URL SENT:", url);

      const response = await axios.post(
        "https://blackhole-api-1z7x.onrender.com/api/scan",
        {
          target: url,
          full_scan: true,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      return response.data;
    } catch (error) {
      console.log("FULL ERROR:", error.response?.data || error.message);

      throw new Error(
        `Web Scan Failed: ${error.response?.data?.detail || error.message}`,
      );
    }
  }

  // OWASP ZAP FULL SCAN
  // ./zap.sh -daemon -port 8090 -config api.disablekey=true
  // docker run -d --name zap -p 8090:8090 ghcr.io/zaproxy/zaproxy:stable zap.sh -daemon -host 0.0.0.0 -port 8090 -config api.key=blackhole123 -config api.addrs.addr.name=.* -config api.addrs.addr.regex=true
  async runZapScan(url) {
    const ZAP_API = process.env.ZAP_API_URL || "http://localhost:8090";
    const ZAP_API_KEY = process.env.ZAP_API_KEY;

    if (!url) throw new Error("URL is required");

    if (!url.startsWith("http")) {
      url = "http://" + url;
    }
    console.log(ZAP_API_KEY);
    try {
      /* =========================
         1️⃣ START SPIDER
      ========================= */
      const spiderRes = await axios.get(`${ZAP_API}/JSON/spider/action/scan/`, {
        params: {
          url,
          recurse: true,
          apikey: ZAP_API_KEY,
        },
      });

      const spiderScanId = spiderRes.data.scan;

      // wait for spider
      while (true) {
        const statusRes = await axios.get(
          `${ZAP_API}/JSON/spider/view/status/`,
          {
            params: {
              scanId: spiderScanId,
              apikey: ZAP_API_KEY,
            },
          },
        );

        if (parseInt(statusRes.data.status) >= 100) break;
      }

      /* =========================
         2️⃣ START ACTIVE SCAN
      ========================= */
      const activeRes = await axios.get(`${ZAP_API}/JSON/ascan/action/scan/`, {
        params: {
          url,
          recurse: true,
          apikey: ZAP_API_KEY,
        },
      });

      const activeScanId = activeRes.data.scan;

      // wait for active scan
      while (true) {
        const statusRes = await axios.get(
          `${ZAP_API}/JSON/ascan/view/status/`,
          {
            params: {
              scanId: activeScanId,
              apikey: ZAP_API_KEY,
            },
          },
        );

        if (parseInt(statusRes.data.status) >= 100) break;
      }

      /* =========================
         3️⃣ FETCH RESULTS
      ========================= */
      const alertsRes = await axios.get(`${ZAP_API}/JSON/core/view/alerts/`, {
        params: {
          baseurl: url,
          start: 0,
          count: 9999,
          apikey: ZAP_API_KEY,
        },
      });

      return {
        message: "ZAP scan completed successfully",
        target: url,
        spiderScanId,
        activeScanId,
        totalFindings: alertsRes.data.alerts.length,
        vulnerabilities: alertsRes.data.alerts,
      };
    } catch (error) {
      throw new Error(`ZAP Scan Failed: ${error.message}`);
    }
  }
}

export default new ScannerService();
